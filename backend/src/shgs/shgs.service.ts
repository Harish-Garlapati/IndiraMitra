import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { createShgSchema } from '../../contracts/validation';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

@Injectable()
export class ShgsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  async list(
    user: AuthenticatedContext,
    query: {
      search?: string;
      districtId?: number;
      mandalId?: number;
      villageId?: number;
      classification?: string;
      verificationStatus?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const scopeWhere = this.geoScope.buildShgWhere(user);

    const where: Prisma.ShgWhereInput = {
      AND: [
        scopeWhere,
        query.districtId ? { districtId: query.districtId } : {},
        query.mandalId ? { mandalId: query.mandalId } : {},
        query.villageId ? { villageId: query.villageId } : {},
        query.classification ? { classification: query.classification } : {},
        query.verificationStatus ? { verificationStatus: query.verificationStatus } : {},
        query.search
          ? {
              OR: [
                { name: { contains: query.search } },
                { groupCode: { contains: query.search } },
              ],
            }
          : {},
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.shg.findMany({
        where,
        include: {
          district: true,
          mandal: true,
          panchayat: true,
          village: true,
          ulb: true,
          leadership: { where: { isCurrent: true }, include: { member: { select: { id: true, publicId: true, fullName: true, systemMemberCode: true } } } },
          savingsAccounts: { where: { accountScope: 'SHG_CORPUS' } },
          _count: { select: { memberships: { where: { status: 'ACTIVE' } }, loanAccounts: true } },
        },
        orderBy: { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.shg.count({ where }),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(user: AuthenticatedContext, idOrPublicId: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const isNumeric = /^\d+$/.test(idOrPublicId);
    const isMemberPortal = this.geoScope.isMemberPortalUserOnly(user);
    const shg = await this.prisma.shg.findFirst({
      where: {
        AND: [
          scopeWhere,
          isNumeric ? { id: Number(idOrPublicId) } : { publicId: idOrPublicId },
        ],
      },
      include: {
        state: true,
        district: true,
        mandal: true,
        panchayat: true,
        village: true,
        ulb: true,
        ...(isMemberPortal ? {} : { bankAccounts: true }),
        leadership: {
          where: { isCurrent: true },
          include: { member: { select: { id: true, publicId: true, systemMemberCode: true, fullName: true, fullNameTe: true } } },
        },
        memberships: {
          where: { status: 'ACTIVE' },
          include: {
            member: {
              select: {
                id: true,
                publicId: true,
                systemMemberCode: true,
                fullName: true,
                fullNameTe: true,
                phoneMasked: !isMemberPortal,
                verificationStatus: true,
                membershipStatus: true,
                savingsAccounts: !isMemberPortal ? { where: { accountScope: 'MEMBER' } } : false,
              },
            },
          },
        },
        savingsAccounts: { where: { accountScope: 'SHG_CORPUS' } },
        loanAccounts: {
          ...(isMemberPortal ? { where: { memberId: user.memberId ?? -1 } } : {}),
          include: {
            member: { select: { fullName: true, systemMemberCode: true } },
          },
        },
        meetings: { orderBy: { scheduledAt: 'desc' }, take: 5 },
      },
    });

    if (!shg) {
      throw new NotFoundException('SHG not found within your authorized geographic scope');
    }

    const verifications = await this.prisma.verificationRecord.findMany({
      where: { entityType: 'SHG', entityId: shg.id },
      orderBy: { verifiedAt: 'desc' },
    });

    return { ...shg, verifications };
  }

  async create(
    user: AuthenticatedContext,
    dto: z.infer<typeof createShgSchema>,
    requestId?: string,
  ) {
    const existing = await this.prisma.shg.findUnique({ where: { groupCode: dto.groupCode } });
    if (existing) {
      throw new ConflictException(`Group code ${dto.groupCode} already exists`);
    }

    // Ensure district/mandal scope authorization for non-statewide users
    if (!this.geoScope.hasStatewideAccess(user)) {
      const allowed = user.scopes.some(
        (s) =>
          (s.scopeLevel === 'DISTRICT' && s.districtId === dto.districtId) ||
          (s.scopeLevel === 'MANDAL' && s.mandalId === dto.mandalId) ||
          (s.scopeLevel === 'VILLAGE' && s.villageId === dto.villageId),
      );
      if (!allowed) {
        throw new ForbiddenException('Cannot register SHG outside your assigned geographic scope');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const shg = await tx.shg.create({
        data: {
          groupCode: dto.groupCode,
          externalGovId: dto.externalGovId || null,
          name: dto.name,
          nameTe: dto.nameTe || null,
          classification: dto.classification,
          stateId: dto.stateId,
          districtId: dto.districtId,
          mandalId: dto.mandalId,
          panchayatId: dto.panchayatId || null,
          villageId: dto.villageId || null,
          ulbId: dto.ulbId || null,
          formationDate: new Date(dto.formationDate),
          monthlySavingsTarget: dto.monthlySavingsTarget,
          meetingFrequency: dto.meetingFrequency,
          meetingDayOfMonth: dto.meetingDayOfMonth,
          verificationStatus: 'PENDING',
          operationalStatus: 'ACTIVE',
          isDemo: true,
        },
      });

      await tx.savingsAccount.create({
        data: {
          accountNumber: `SAV-CORP-${shg.groupCode}`,
          shgId: shg.id,
          accountScope: 'SHG_CORPUS',
          currentBalance: '0.00',
          totalDeposited: '0.00',
        },
      });

      const wf = await tx.approvalWorkflow.findUnique({ where: { code: 'WF_SHG_VERIFY' } });
      if (wf) {
        await tx.approvalRequest.create({
          data: {
            workflowId: wf.id,
            entityType: 'SHG',
            entityId: shg.id,
            makerUserId: user.userId,
            payloadSnapshot: { groupCode: shg.groupCode, name: shg.name },
            status: 'PENDING',
          },
        });
      }

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'SHG_CREATED',
          entityType: 'SHG',
          entityId: shg.id,
          newValues: { groupCode: shg.groupCode, name: shg.name, verificationStatus: 'PENDING' },
          requestId,
        },
        tx,
      );

      return shg;
    });
  }

  async verify(
    user: AuthenticatedContext,
    id: number,
    decision: 'VERIFIED' | 'REJECTED',
    notes?: string,
    requestId?: string,
  ) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const shg = await this.prisma.shg.findFirst({ where: { AND: [scopeWhere, { id }] } });
    if (!shg) {
      throw new NotFoundException('SHG not found within your scope');
    }
    if (shg.verificationStatus !== 'PENDING') {
      throw new ConflictException(`SHG is already finalized (${shg.verificationStatus})`);
    }

    const pendingApproval = await this.prisma.approvalRequest.findFirst({
      where: { entityType: 'SHG', entityId: shg.id, status: 'PENDING' },
    });
    if (pendingApproval && pendingApproval.makerUserId === user.userId) {
      throw new ForbiddenException(
        'Maker-checker violation: creator cannot approve or verify their own SHG registration',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.shg.updateMany({
        where: { id: shg.id, verificationStatus: 'PENDING' },
        data: { verificationStatus: decision },
      });
      if (claim.count === 0) {
        throw new ConflictException(`SHG verification has already been finalized concurrently`);
      }
      const updated = await tx.shg.findUniqueOrThrow({ where: { id: shg.id } });

      await tx.verificationRecord.create({
        data: {
          entityType: 'SHG',
          entityId: shg.id,
          status: decision,
          verifierUserId: user.userId,
          notes: notes || null,
        },
      });

      if (pendingApproval) {
        await tx.approvalRequest.updateMany({
          where: { id: pendingApproval.id, status: 'PENDING' },
          data: { status: decision === 'VERIFIED' ? 'APPROVED' : 'REJECTED' },
        });
        await tx.approvalAction.create({
          data: {
            approvalRequestId: pendingApproval.id,
            checkerUserId: user.userId,
            action: decision === 'VERIFIED' ? 'APPROVE' : 'REJECT',
            reason: notes || null,
          },
        });
      }

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: `SHG_${decision}`,
          entityType: 'SHG',
          entityId: shg.id,
          previousValues: { verificationStatus: shg.verificationStatus },
          newValues: { verificationStatus: decision },
          reason: notes,
          requestId,
        },
        tx,
      );

      return updated;
    });
  }
}
