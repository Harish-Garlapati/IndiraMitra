import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

export const actApprovalSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().max(500).optional(),
});

export type ActApprovalDto = z.infer<typeof actApprovalSchema>;

@Injectable()
export class ApprovalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(status?: string) {
    return this.prisma.approvalRequest.findMany({
      where: status ? { status } : undefined,
      include: {
        workflow: true,
        maker: { select: { id: true, username: true, fullName: true } },
        actions: { include: { checker: { select: { id: true, username: true, fullName: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async act(user: AuthenticatedContext, id: number, body: ActApprovalDto, requestId?: string) {
    const reqRecord = await this.prisma.approvalRequest.findUnique({
      where: { id },
      include: { workflow: true },
    });
    if (!reqRecord) throw new NotFoundException('Approval request not found');
    if (reqRecord.workflow.requireMakerChecker && reqRecord.makerUserId === user.userId) {
      throw new ForbiddenException('Maker-checker violation: maker cannot act on their own request');
    }

    return this.prisma.$transaction(async (tx) => {
      const nextStatus = body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
      const updated = await tx.approvalRequest.update({
        where: { id },
        data: { status: nextStatus },
      });
      await tx.approvalAction.create({
        data: {
          approvalRequestId: id,
          checkerUserId: user.userId,
          action: body.action,
          reason: body.reason || null,
        },
      });

      if (reqRecord.entityType === 'SHG') {
        await tx.shg.update({
          where: { id: reqRecord.entityId },
          data: { verificationStatus: body.action === 'APPROVE' ? 'VERIFIED' : 'REJECTED' },
        });
      } else if (reqRecord.entityType === 'LOAN_APPLICATION') {
        await tx.loanApplication.update({
          where: { id: reqRecord.entityId },
          data: { status: body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED' },
        });
      }

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: `APPROVAL_${nextStatus}`,
          entityType: reqRecord.entityType,
          entityId: reqRecord.entityId,
          reason: body.reason,
          requestId,
        },
        tx,
      );

      return updated;
    });
  }
}
