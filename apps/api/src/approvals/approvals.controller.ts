import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const actSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().max(500).optional(),
});

@ApiTags('Approvals (Maker-Checker)')
@ApiBearerAuth()
@Controller('approvals')
export class ApprovalsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @RequirePermissions('approval:read')
  @Get()
  @ApiOperation({ summary: 'List maker-checker approval requests and action history' })
  async list(@Query('status') status?: string) {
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

  @RequirePermissions('approval:act')
  @Post(':id/act')
  @ApiOperation({ summary: 'Approve or reject request with strict maker-checker segregation' })
  async act(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(actSchema)) body: z.infer<typeof actSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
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

      await this.audit.log({
        actorUserId: user.userId,
        actorUsername: user.username,
        action: `APPROVAL_${nextStatus}`,
        entityType: reqRecord.entityType,
        entityId: reqRecord.entityId,
        reason: body.reason,
        requestId: req.requestId,
      }, tx);

      return updated;
    });
  }
}
