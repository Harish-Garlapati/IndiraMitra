import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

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
    private readonly geoScope: GeographyScopeService,
  ) {}

  async list(user: AuthenticatedContext, status?: string) {
    if (this.geoScope.hasStatewideAccess(user)) {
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

    const scopeWhere = this.geoScope.buildShgWhere(user);
    const [scopedShgs, scopedApps] = await Promise.all([
      this.prisma.shg.findMany({ where: scopeWhere, select: { id: true } }),
      this.prisma.loanApplication.findMany({ where: { shg: scopeWhere }, select: { id: true } }),
    ]);
    const shgIds = scopedShgs.map((s) => s.id);
    const appIds = scopedApps.map((a) => a.id);

    const entityFilters = [
      ...(shgIds.length > 0 ? [{ entityType: 'SHG', entityId: { in: shgIds } }] : []),
      ...(appIds.length > 0
        ? [{ entityType: 'LOAN_APPLICATION', entityId: { in: appIds } }]
        : []),
    ];
    if (entityFilters.length === 0) return [];

    return this.prisma.approvalRequest.findMany({
      where: {
        ...(status ? { status } : {}),
        OR: entityFilters,
      },
      include: {
        workflow: true,
        maker: { select: { id: true, username: true, fullName: true } },
        actions: { include: { checker: { select: { id: true, username: true, fullName: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async verifyEntityScope(user: AuthenticatedContext, entityType: string, entityId: number) {
    if (this.geoScope.hasStatewideAccess(user)) return;
    const scopeWhere = this.geoScope.buildShgWhere(user);
    if (entityType === 'SHG') {
      const shg = await this.prisma.shg.findFirst({
        where: { AND: [scopeWhere, { id: entityId }] },
        select: { id: true },
      });
      if (!shg) throw new NotFoundException('Approval request target SHG not found in your scope');
      return;
    }
    if (entityType === 'LOAN_APPLICATION') {
      const app = await this.prisma.loanApplication.findFirst({
        where: { id: entityId, shg: scopeWhere },
        select: { id: true },
      });
      if (!app) {
        throw new NotFoundException('Approval request target loan application not found in your scope');
      }
      return;
    }
    throw new ForbiddenException('Approval entity outside authorized geographic scope');
  }

  async act(user: AuthenticatedContext, id: number, body: ActApprovalDto, requestId?: string) {
    const reqRecord = await this.prisma.approvalRequest.findUnique({
      where: { id },
      include: { workflow: true },
    });
    if (!reqRecord) throw new NotFoundException('Approval request not found');
    await this.verifyEntityScope(user, reqRecord.entityType, reqRecord.entityId);

    if (reqRecord.status !== 'PENDING') {
      throw new ConflictException(`Approval request is already finalized (${reqRecord.status})`);
    }
    if (reqRecord.workflow.requireMakerChecker && reqRecord.makerUserId === user.userId) {
      throw new ForbiddenException('Maker-checker violation: maker cannot act on their own request');
    }

    return this.prisma.$transaction(async (tx) => {
      const nextStatus = body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
      const claim = await tx.approvalRequest.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: nextStatus },
      });
      if (claim.count === 0) {
        throw new ConflictException('Approval request has already been decided concurrently');
      }

      await tx.approvalAction.create({
        data: {
          approvalRequestId: id,
          checkerUserId: user.userId,
          action: body.action,
          reason: body.reason || null,
        },
      });

      if (reqRecord.entityType === 'SHG') {
        const shgDecision = body.action === 'APPROVE' ? 'VERIFIED' : 'REJECTED';
        const shgClaim = await tx.shg.updateMany({
          where: { id: reqRecord.entityId, verificationStatus: 'PENDING' },
          data: { verificationStatus: shgDecision },
        });
        if (shgClaim.count === 0) {
          throw new ConflictException('Target SHG verification has already been finalized');
        }
      } else if (reqRecord.entityType === 'LOAN_APPLICATION') {
        const appLock = await tx.loanApplication.updateMany({
          where: { id: reqRecord.entityId, status: 'SUBMITTED' },
          data: { status: nextStatus },
        });
        if (appLock.count === 0) {
          throw new ConflictException('Target loan application has already been processed');
        }
        const app = await tx.loanApplication.findUniqueOrThrow({ where: { id: reqRecord.entityId } });
        await tx.loanApproval.create({
          data: {
            loanApplicationId: app.id,
            approverUserId: user.userId,
            decision: nextStatus,
            sanctionedAmount: nextStatus === 'APPROVED' ? app.requestedPrincipal : null,
            remarks: body.reason || null,
          },
        });
        if (nextStatus === 'APPROVED') {
          const existingAccount = await tx.loanAccount.findUnique({
            where: { loanApplicationId: app.id },
          });
          if (!existingAccount) {
            await tx.loanAccount.create({
              data: {
                loanNumber: `LN-${crypto.randomUUID().slice(0, 10).toUpperCase()}-${app.id}`,
                loanApplicationId: app.id,
                shgId: app.shgId,
                memberId: app.memberId,
                lenderCategory: app.lenderCategory,
                lenderName: app.lenderName,
                sanctionedPrincipal: app.requestedPrincipal,
                annualInterestRate: app.annualInterestRate,
                tenureMonths: app.tenureMonths,
                status: 'SANCTIONED',
              },
            });
          }
        }
      }

      const updated = await tx.approvalRequest.findUniqueOrThrow({ where: { id } });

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
