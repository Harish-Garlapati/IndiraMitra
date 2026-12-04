import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

export const applySchemeSchema = z.object({
  schemeId: z.number().int().positive(),
  shgId: z.number().int().positive(),
  memberId: z.number().int().positive(),
  consentGranted: z.boolean().refine((v) => v === true, 'Consent is required'),
});

export const schemeStatusUpdateSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'APPROVED_DEMO', 'REJECTED']),
  remarks: z.string().max(300).optional(),
});

export type ApplySchemeDto = z.infer<typeof applySchemeSchema>;
export type SchemeStatusUpdateDto = z.infer<typeof schemeStatusUpdateSchema>;

@Injectable()
export class SchemesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  async listSchemes() {
    return this.prisma.scheme.findMany({
      where: { deletedAt: null, isActive: true },
      include: { eligibilityRules: true, _count: { select: { applications: true } } },
    });
  }

  async listApplications(user: AuthenticatedContext) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.schemeApplication.findMany({
      where: { shg: scopeWhere },
      include: {
        scheme: { select: { code: true, name: true, nameTe: true } },
        shg: { select: { id: true, groupCode: true, name: true } },
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
        statusHistory: { orderBy: { changedAt: 'desc' } },
        benefits: true,
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async apply(user: AuthenticatedContext, body: ApplySchemeDto, requestId?: string) {
    if (this.geoScope.isMemberPortalUserOnly(user) && body.memberId !== user.memberId) {
      throw new ForbiddenException('Members can only submit scheme applications for themselves');
    }
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const membership = await this.prisma.shgMembership.findFirst({
      where: { shgId: body.shgId, memberId: body.memberId, status: 'ACTIVE', shg: scopeWhere },
      select: { id: true },
    });
    if (!membership) {
      throw new ForbiddenException('Target SHG member is outside your authorized geographic scope');
    }

    return this.prisma.$transaction(async (tx) => {
      const app = await tx.schemeApplication.create({
        data: {
          applicationNumber: `SAPP-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
          schemeId: body.schemeId,
          shgId: body.shgId,
          memberId: body.memberId,
          consentGranted: body.consentGranted,
          status: 'SUBMITTED',
          departmentVerification: 'NOT_VERIFIED_EXTERNAL',
        },
      });
      await tx.schemeStatusHistory.create({
        data: {
          schemeApplicationId: app.id,
          toStatus: 'SUBMITTED',
          changedByUserId: user.userId,
          remarks: 'Submitted via SakhiSetu prototype (requires authorized external verification)',
        },
      });
      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'SCHEME_APPLICATION_SUBMITTED',
          entityType: 'SCHEME_APPLICATION',
          entityId: app.id,
          requestId,
        },
        tx,
      );
      return app;
    });
  }

  async updateStatus(user: AuthenticatedContext, id: number, body: SchemeStatusUpdateDto) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const scopedApp = await this.prisma.schemeApplication.findFirst({
      where: { id, shg: scopeWhere },
      select: { id: true },
    });
    if (!scopedApp) {
      throw new NotFoundException('Scheme application not found within your scope');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.schemeApplication.findUniqueOrThrow({ where: { id } });
      const updated = await tx.schemeApplication.update({
        where: { id },
        data: {
          status: body.status,
          departmentVerification: body.status === 'APPROVED_DEMO' ? 'DEMO_SIMULATED' : 'NOT_VERIFIED_EXTERNAL',
        },
      });
      await tx.schemeStatusHistory.create({
        data: {
          schemeApplicationId: id,
          fromStatus: existing.status,
          toStatus: body.status,
          changedByUserId: user.userId,
          remarks: body.remarks || null,
        },
      });
      return updated;
    });
  }

  async listBenefits(user: AuthenticatedContext) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.benefitRecord.findMany({
      where: { schemeApplication: { shg: scopeWhere } },
      include: {
        member: { select: { fullName: true, systemMemberCode: true } },
        schemeApplication: { include: { scheme: { select: { name: true, code: true } } } },
      },
      orderBy: { recordedAt: 'desc' },
    });
  }
}
