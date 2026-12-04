import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { createMemberSchema } from '../../contracts/validation';
import { maskBankAccount } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  async list(
    user: AuthenticatedContext,
    query: {
      search?: string;
      shgId?: number;
      verificationStatus?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const shgScopeWhere = this.geoScope.buildShgWhere(user);

    const where: Prisma.MemberWhereInput = {
      deletedAt: null,
      ...(this.geoScope.isOrdinaryMemberOnly(user)
        ? { id: user.memberId ?? -1 }
        : {}),
      memberships: {
        some: {
          status: 'ACTIVE',
          shg: shgScopeWhere,
          ...(query.shgId ? { shgId: query.shgId } : {}),
        },
      },
      ...(query.verificationStatus ? { verificationStatus: query.verificationStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search } },
              { systemMemberCode: { contains: query.search } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        select: {
          id: true,
          publicId: true,
          systemMemberCode: true,
          fullName: true,
          fullNameTe: true,
          phoneMasked: true,
          socialCategory: true,
          occupation: true,
          verificationStatus: true,
          membershipStatus: true,
          isDemo: true,
          memberships: {
            where: { status: 'ACTIVE' },
            include: {
              shg: {
                select: {
                  id: true,
                  publicId: true,
                  name: true,
                  groupCode: true,
                  district: { select: { name: true } },
                  mandal: { select: { name: true } },
                },
              },
            },
          },
          savingsAccounts: {
            where: { accountScope: 'MEMBER' },
            select: { accountNumber: true, currentBalance: true },
          },
        },
        orderBy: { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.member.count({ where }),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(user: AuthenticatedContext, idOrPublicId: string) {
    const shgScopeWhere = this.geoScope.buildShgWhere(user);
    const isNumeric = /^\d+$/.test(idOrPublicId);
    const member = await this.prisma.member.findFirst({
      where: {
        deletedAt: null,
        AND: [
          isNumeric ? { id: Number(idOrPublicId) } : { publicId: idOrPublicId },
          {
            memberships: {
              some: { status: 'ACTIVE', shg: shgScopeWhere },
            },
          },
        ],
      },
      select: {
        id: true,
        publicId: true,
        systemMemberCode: true,
        externalGovId: true,
        fullName: true,
        fullNameTe: true,
        guardianName: true,
        phoneMasked: true,
        dateOfBirth: true,
        gender: true,
        socialCategory: true,
        occupation: true,
        householdIncomeBand: true,
        verificationStatus: true,
        membershipStatus: true,
        isDemo: true,
        createdAt: true,
        memberships: {
          where: { status: 'ACTIVE' },
          include: {
            shg: {
              include: { district: true, mandal: true, village: true, panchayat: true, ulb: true },
            },
          },
        },
        leadership: { where: { isCurrent: true } },
        bankAccounts: {
          select: {
            publicId: true,
            bankName: true,
            branchName: true,
            ifscCode: true,
            accountMasked: true,
            accountType: true,
            linkageStatus: true,
          },
        },
        consents: { orderBy: { grantedAt: 'desc' } },
        documents: {
          select: {
            publicId: true,
            documentType: true,
            referenceNumber: true,
            verificationStatus: true,
          },
        },
        savingsAccounts: { where: { accountScope: 'MEMBER' } },
        loanAccounts: true,
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found within your authorized scope');
    }

    if (this.geoScope.isOrdinaryMemberOnly(user) && user.memberId !== member.id) {
      throw new NotFoundException('Member not found within your authorized scope');
    }

    // Privacy safeguard: prevent SHG office bearers / members from inspecting private bank/guardian/DOB of peers
    const isPeerMemberOnly =
      this.geoScope.isMemberPortalUserOnly(user) && user.memberId !== member.id;
    if (isPeerMemberOnly) {
      return {
        id: member.id,
        publicId: member.publicId,
        systemMemberCode: member.systemMemberCode,
        fullName: member.fullName,
        fullNameTe: member.fullNameTe,
        verificationStatus: member.verificationStatus,
        membershipStatus: member.membershipStatus,
        memberships: member.memberships,
        privacyRestricted: true,
      };
    }

    return member;
  }

  async create(
    user: AuthenticatedContext,
    dto: z.infer<typeof createMemberSchema>,
    requestId?: string,
  ) {
    const shgScopeWhere = this.geoScope.buildShgWhere(user);
    const shg = await this.prisma.shg.findFirst({
      where: { AND: [shgScopeWhere, { id: dto.shgId }] },
    });
    if (!shg) {
      throw new ForbiddenException('Target SHG is outside your authorized geographic scope');
    }

    return this.prisma.$transaction(async (tx) => {
      const sysCode = `MEM-TS-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
      const phoneMasked = `XXXXXX${dto.phone.slice(-4)}`;

      const member = await tx.member.create({
        data: {
          systemMemberCode: sysCode,
          fullName: dto.fullName,
          fullNameTe: dto.fullNameTe || null,
          guardianName: dto.guardianName,
          phoneEncrypted: this.crypto.encryptField(dto.phone),
          phoneMasked,
          dateOfBirth: new Date(dto.dateOfBirth),
          gender: dto.gender,
          socialCategory: dto.socialCategory,
          verificationStatus: 'PENDING',
          membershipStatus: 'ACTIVE',
          isDemo: true,
        },
      });

      await tx.shgMembership.create({
        data: {
          shgId: shg.id,
          memberId: member.id,
          roleInGroup: dto.designation,
          status: 'ACTIVE',
        },
      });

      if (dto.designation !== 'MEMBER') {
        await tx.shgLeadership.updateMany({
          where: { shgId: shg.id, designation: dto.designation, isCurrent: true },
          data: { isCurrent: false, endDate: new Date() },
        });
        await tx.shgLeadership.create({
          data: {
            shgId: shg.id,
            memberId: member.id,
            designation: dto.designation,
            startDate: new Date(),
            isCurrent: true,
            resolutionRef: `RES-APPT-${shg.groupCode}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          },
        });
      }

      await tx.memberConsent.create({
        data: {
          memberId: member.id,
          consentType: 'DPDP_DATA_PROCESSING',
          policyVersion: 'v1.0-demo',
          granted: dto.consentAccepted,
          channel: 'WEB',
        },
      });

      if (dto.bankAccountNumber && dto.bankName && dto.bankIfsc) {
        await tx.bankAccount.create({
          data: {
            ownerType: 'MEMBER',
            memberId: member.id,
            bankName: dto.bankName,
            ifscCode: dto.bankIfsc,
            accountEncrypted: this.crypto.encryptField(dto.bankAccountNumber),
            accountMasked: maskBankAccount(dto.bankAccountNumber),
            accountType: 'SAVINGS',
            isPrimary: true,
            linkageStatus: 'PENDING',
          },
        });
      }

      await tx.savingsAccount.create({
        data: {
          accountNumber: `SAV-${sysCode}`,
          shgId: shg.id,
          memberId: member.id,
          accountScope: 'MEMBER',
          currentBalance: '0.00',
          totalDeposited: '0.00',
        },
      });

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'MEMBER_CREATED',
          entityType: 'MEMBER',
          entityId: member.id,
          newValues: { systemMemberCode: sysCode, shgId: shg.id, designation: dto.designation },
          requestId,
        },
        tx,
      );

      return {
        id: member.id,
        publicId: member.publicId,
        systemMemberCode: member.systemMemberCode,
        fullName: member.fullName,
        phoneMasked: member.phoneMasked,
        verificationStatus: member.verificationStatus,
      };
    });
  }

  async verify(
    user: AuthenticatedContext,
    memberId: number,
    decision: 'VERIFIED' | 'REJECTED',
    notes?: string,
    requestId?: string,
  ) {
    const shgScopeWhere = this.geoScope.buildShgWhere(user);
    const member = await this.prisma.member.findFirst({
      where: { id: memberId, memberships: { some: { shg: shgScopeWhere } } },
    });
    if (!member) {
      throw new NotFoundException('Member not found within your scope');
    }
    if (member.verificationStatus !== 'PENDING') {
      throw new ConflictException(`Member verification is already finalized (${member.verificationStatus})`);
    }

    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.member.updateMany({
        where: { id: memberId, verificationStatus: 'PENDING' },
        data: { verificationStatus: decision },
      });
      if (claim.count === 0) {
        throw new ConflictException('Member verification was finalized concurrently');
      }
      const updated = await tx.member.findUniqueOrThrow({ where: { id: memberId } });
      await tx.verificationRecord.create({
        data: {
          entityType: 'MEMBER',
          entityId: memberId,
          status: decision,
          verifierUserId: user.userId,
          notes: notes || null,
        },
      });
      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: `MEMBER_${decision}`,
          entityType: 'MEMBER',
          entityId: memberId,
          previousValues: { verificationStatus: member.verificationStatus },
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
