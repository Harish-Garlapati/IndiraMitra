import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { AuthUserProfile, GeographyScopeLevel, LanguageCode, PermissionCode, RoleCode } from '../../contracts/shared-types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly cryptoService: CryptoService,
    private readonly auditService: AuditService,
  ) {}

  async login(params: {
    username: string;
    password: string;
    deviceInfo?: string;
    ipAddress?: string;
    requestId?: string;
  }) {
    const user = await this.prisma.user.findUnique({
      where: { username: params.username },
      include: {
        userRoles: {
          include: {
            role: { include: { rolePermissions: { include: { permission: true } } } },
          },
        },
        geographicScopes: true,
        member: { include: { memberships: { where: { status: 'ACTIVE' }, include: { shg: true } } } },
        fieldOfficer: true,
      },
    });

    if (!user || !user.isActive || user.deletedAt) {
      await this.prisma.securityEvent.create({
        data: {
          eventType: 'LOGIN_FAILED_UNKNOWN_USER',
          severity: 'WARN',
          ipAddress: params.ipAddress ?? null,
          details: { username: params.username },
        },
      });
      throw new UnauthorizedException('Invalid username or password');
    }

    const lockoutWindowStart = new Date(Date.now() - 15 * 60 * 1000);
    const sinceDate =
      user.lastLoginAt && user.lastLoginAt > lockoutWindowStart
        ? user.lastLoginAt
        : lockoutWindowStart;
    const recentFailures = await this.prisma.securityEvent.count({
      where: {
        userId: user.id,
        eventType: 'LOGIN_FAILED_BAD_PASSWORD',
        createdAt: { gte: sinceDate },
      },
    });
    if (recentFailures >= 10) {
      await this.prisma.securityEvent.create({
        data: {
          userId: user.id,
          eventType: 'ACCOUNT_LOGIN_LOCKED',
          severity: 'WARN',
          ipAddress: params.ipAddress ?? null,
          details: { username: params.username, recentFailures },
        },
      });
      throw new ForbiddenException(
        'Account temporarily locked due to repeated failed login attempts. Please wait 15 minutes.',
      );
    }

    const valid = await this.cryptoService.verifyPassword(user.passwordHash, params.password);
    if (!valid) {
      await this.prisma.securityEvent.create({
        data: {
          userId: user.id,
          eventType: 'LOGIN_FAILED_BAD_PASSWORD',
          severity: 'WARN',
          ipAddress: params.ipAddress ?? null,
          details: { username: params.username },
        },
      });
      throw new UnauthorizedException('Invalid username or password');
    }

    const familyId = crypto.randomUUID();
    const roles = user.userRoles.map((ur) => ur.role.code as RoleCode);
    const accessToken = await this.signAccessToken(user.id, user.publicId, user.username, roles, familyId);
    const { rawRefreshToken } = await this.issueRefreshToken(
      user.id,
      familyId,
      params.deviceInfo,
      params.ipAddress,
    );

    await this.prisma.loginSession.create({
      data: {
        userId: user.id,
        familyId,
        userAgent: params.deviceInfo ?? null,
        ipAddress: params.ipAddress ?? null,
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditService.log({
      actorUserId: user.id,
      actorUsername: user.username,
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: user.publicId,
      requestId: params.requestId,
      ipAddress: params.ipAddress,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL') || '15m',
      user: this.mapUserProfile(user),
    };
  }

  async refresh(params: {
    refreshToken: string;
    ipAddress?: string;
    deviceInfo?: string;
    requestId?: string;
  }) {
    const tokenHash = this.cryptoService.hashToken(params.refreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            userRoles: {
              include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
            },
            geographicScopes: true,
            member: { include: { memberships: { where: { status: 'ACTIVE' }, include: { shg: true } } } },
            fieldOfficer: true,
          },
        },
      },
    });

    if (!existing) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Detect refresh token reuse attack: revoke entire family and close active login sessions!
    const now = new Date();
    if (existing.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      await this.prisma.loginSession.updateMany({
        where: { familyId: existing.familyId, endedAt: null },
        data: { endedAt: now },
      });
      await this.prisma.securityEvent.create({
        data: {
          userId: existing.userId,
          eventType: 'REFRESH_TOKEN_REUSE_DETECTED',
          severity: 'CRITICAL',
          ipAddress: params.ipAddress ?? null,
          details: { familyId: existing.familyId },
        },
      });
      throw new ForbiddenException('Refresh token reuse detected. Session family revoked.');
    }

    if (existing.expiresAt < now || !existing.user.isActive || existing.user.deletedAt) {
      throw new UnauthorizedException('Refresh token expired or account inactive');
    }

    const ttlDays = Number(this.config.get<string>('JWT_REFRESH_TTL_DAYS') || 7);
    const nextExpiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
    const nextRawToken = `${crypto.randomBytes(32).toString('hex')}.${existing.familyId}`;
    const nextTokenHash = this.cryptoService.hashToken(nextRawToken);

    const rotation = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.refreshToken.updateMany({
        where: { id: existing.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (claimed.count === 0) {
        await tx.refreshToken.updateMany({
          where: { familyId: existing.familyId, revokedAt: null },
          data: { revokedAt: now },
        });
        await tx.loginSession.updateMany({
          where: { familyId: existing.familyId, endedAt: null },
          data: { endedAt: now },
        });
        await tx.securityEvent.create({
          data: {
            userId: existing.userId,
            eventType: 'REFRESH_TOKEN_REUSE_DETECTED',
            severity: 'CRITICAL',
            ipAddress: params.ipAddress ?? null,
            details: { familyId: existing.familyId, concurrentRace: true },
          },
        });
        return { conflict: true as const };
      }

      const nextRecord = await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: nextTokenHash,
          familyId: existing.familyId,
          expiresAt: nextExpiresAt,
          deviceInfo: params.deviceInfo ?? null,
          ipAddress: params.ipAddress ?? null,
        },
      });

      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { replacedByTokenId: nextRecord.id },
      });

      await tx.loginSession.updateMany({
        where: { userId: existing.userId, familyId: existing.familyId, endedAt: null },
        data: { lastSeenAt: now },
      });

      return { conflict: false as const };
    });

    if (rotation.conflict) {
      throw new ForbiddenException('Refresh token reuse detected. Session family revoked.');
    }

    const roles = existing.user.userRoles.map((ur) => ur.role.code as RoleCode);
    const accessToken = await this.signAccessToken(
      existing.user.id,
      existing.user.publicId,
      existing.user.username,
      roles,
      existing.familyId,
    );

    return {
      accessToken,
      refreshToken: nextRawToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL') || '15m',
      user: this.mapUserProfile(existing.user),
    };
  }

  async logout(
    refreshToken: string,
    userId: number,
    username: string,
    requestId?: string,
    sessionFamilyId?: string,
  ) {
    const tokenHash = this.cryptoService.hashToken(refreshToken);
    const existing = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    const familiesToRevoke = new Set<string>();
    if (existing && existing.userId === userId) {
      familiesToRevoke.add(existing.familyId);
    }
    if (
      sessionFamilyId &&
      (!existing || existing.userId !== userId || existing.familyId === sessionFamilyId)
    ) {
      familiesToRevoke.add(sessionFamilyId);
    }

    const now = new Date();
    for (const familyId of familiesToRevoke) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, familyId, revokedAt: null },
        data: { revokedAt: now },
      });
      await this.prisma.loginSession.updateMany({
        where: { userId, familyId, endedAt: null },
        data: { endedAt: now },
      });
    }
    await this.auditService.log({
      actorUserId: userId,
      actorUsername: username,
      action: 'USER_LOGOUT',
      entityType: 'USER',
      entityId: String(userId),
      requestId,
    });
    return { loggedOut: true };
  }

  async getMe(userId: number): Promise<AuthUserProfile> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        userRoles: {
          include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
        },
        geographicScopes: true,
        member: { include: { memberships: { where: { status: 'ACTIVE' }, include: { shg: true } } } },
        fieldOfficer: true,
      },
    });
    return this.mapUserProfile(user);
  }

  async updateLanguage(userId: number, language: LanguageCode) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { preferredLanguage: language },
    });
    return { preferredLanguage: language };
  }

  private async signAccessToken(
    userId: number,
    publicId: string,
    username: string,
    roles: RoleCode[],
    familyId: string,
  ) {
    return this.jwtService.signAsync({
      sub: userId,
      publicId,
      username,
      roles,
      familyId,
    });
  }

  private async issueRefreshToken(
    userId: number,
    familyId: string,
    deviceInfo?: string,
    ipAddress?: string,
  ) {
    const rawRefreshToken = `${crypto.randomBytes(32).toString('hex')}.${familyId}`;
    const tokenHash = this.cryptoService.hashToken(rawRefreshToken);
    const ttlDays = Number(this.config.get<string>('JWT_REFRESH_TTL_DAYS') || 7);
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

    const tokenRecord = await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        familyId,
        expiresAt,
        deviceInfo: deviceInfo ?? null,
        ipAddress: ipAddress ?? null,
      },
    });
    return { rawRefreshToken, tokenRecord };
  }

  private mapUserProfile(user: {
    publicId: string;
    username: string;
    fullName: string;
    fullNameTe: string | null;
    email: string | null;
    phoneMasked: string;
    preferredLanguage: string;
    isDemoAccount: boolean;
    userRoles: { role: { code: string; rolePermissions: { permission: { code: string } }[] } }[];
    geographicScopes: {
      scopeLevel: string;
      stateId: number | null;
      districtId: number | null;
      mandalId: number | null;
      villageId: number | null;
      panchayatId: number | null;
      ulbId: number | null;
      shgId: number | null;
    }[];
    member: { publicId: string; memberships: { shg: { publicId: string } }[] } | null;
    fieldOfficer: { publicId: string } | null;
  }): AuthUserProfile {
    const roles = user.userRoles.map((ur) => ur.role.code as RoleCode);
    const permissions = Array.from(
      new Set(
        user.userRoles.flatMap((ur) =>
          ur.role.rolePermissions.map((rp) => rp.permission.code as PermissionCode),
        ),
      ),
    );
    return {
      publicId: user.publicId,
      username: user.username,
      fullName: user.fullName,
      fullNameTe: user.fullNameTe,
      email: user.email,
      phoneMasked: user.phoneMasked,
      preferredLanguage: (user.preferredLanguage === 'te' ? 'te' : 'en') as LanguageCode,
      roles,
      permissions,
      scopes: user.geographicScopes.map((gs) => ({
        scopeLevel: gs.scopeLevel as GeographyScopeLevel,
        stateId: gs.stateId,
        districtId: gs.districtId,
        mandalId: gs.mandalId,
        villageId: gs.villageId,
        panchayatId: gs.panchayatId,
        ulbId: gs.ulbId,
        shgId: gs.shgId,
      })),
      memberPublicId: user.member?.publicId ?? null,
      shgPublicId: user.member?.memberships?.[0]?.shg?.publicId ?? null,
      fieldOfficerPublicId: user.fieldOfficer?.publicId ?? null,
      isDemoAccount: user.isDemoAccount,
    };
  }
}
