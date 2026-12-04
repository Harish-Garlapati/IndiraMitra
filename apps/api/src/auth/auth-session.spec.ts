import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { JwtPayload, JwtStrategy } from './jwt.strategy';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';

describe('Phase 4A Priority 4 — Access Token Revocation & Atomic Refresh Rotation', () => {
  const config = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_REFRESH_TTL_DAYS') return '7';
      if (key === 'JWT_ACCESS_TTL') return '15m';
      return undefined;
    }),
    getOrThrow: jest.fn((key: string) => {
      if (key === 'JWT_ACCESS_SECRET') return 'test-jwt-access-secret-1234567890123456';
      throw new Error(`Unexpected key ${key}`);
    }),
  } as unknown as ConfigService;

  describe('JwtStrategy.validate', () => {
    const activeUserRecord = {
      id: 10,
      publicId: 'u-10',
      username: 'member_lakshmi',
      fullName: 'Lakshmi Devi',
      isActive: true,
      deletedAt: null,
      memberId: 101,
      fieldOfficer: null,
      geographicScopes: [],
      userRoles: [
        {
          role: {
            code: 'SHG_MEMBER',
            rolePermissions: [{ permission: { code: 'member:read' } }],
          },
        },
      ],
    };

    const basePayload: JwtPayload = {
      sub: 10,
      publicId: 'u-10',
      username: 'member_lakshmi',
      roles: ['SHG_MEMBER'],
      familyId: 'fam-active-1',
    };

    it('rejects JWT without familyId claim', async () => {
      const prisma = { user: { findUnique: jest.fn() } } as unknown as PrismaService;
      const strategy = new JwtStrategy(config, prisma);

      const res = await strategy.validate({ ...basePayload, familyId: undefined });
      expect(res).toBeNull();
    });

    it('rejects JWT when loginSession is ended or missing', async () => {
      const prisma = {
        user: { findUnique: jest.fn().mockResolvedValue(activeUserRecord) },
        loginSession: { findFirst: jest.fn().mockResolvedValue(null) },
        refreshToken: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      } as unknown as PrismaService;
      const strategy = new JwtStrategy(config, prisma);

      expect(await strategy.validate(basePayload)).toBeNull();
    });

    it('rejects JWT when refreshToken family is fully revoked or expired', async () => {
      const prisma = {
        user: { findUnique: jest.fn().mockResolvedValue(activeUserRecord) },
        loginSession: { findFirst: jest.fn().mockResolvedValue({ id: 2 }) },
        refreshToken: { findFirst: jest.fn().mockResolvedValue(null) },
      } as unknown as PrismaService;
      const strategy = new JwtStrategy(config, prisma);

      expect(await strategy.validate(basePayload)).toBeNull();
    });

    it('accepts active session and propagates familyId onto AuthenticatedContext', async () => {
      const prisma = {
        user: { findUnique: jest.fn().mockResolvedValue(activeUserRecord) },
        loginSession: { findFirst: jest.fn().mockResolvedValue({ id: 2 }) },
        refreshToken: { findFirst: jest.fn().mockResolvedValue({ id: 3 }) },
      } as unknown as PrismaService;
      const strategy = new JwtStrategy(config, prisma);

      const ctx = await strategy.validate(basePayload);
      expect(ctx).not.toBeNull();
      expect(ctx?.familyId).toBe('fam-active-1');
      expect(ctx?.memberId).toBe(101);
    });
  });

  describe('AuthService.refresh & logout', () => {
    it('closes both refresh tokens and loginSessions only for the logged-out family', async () => {
      const refreshUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
      const sessionUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
      const prisma = {
        refreshToken: {
          findUnique: jest.fn().mockResolvedValue({ id: 55, userId: 10, familyId: 'fam-logout-1' }),
          updateMany: refreshUpdateMany,
        },
        loginSession: { updateMany: sessionUpdateMany },
      } as unknown as PrismaService;

      const service = new AuthService(
        prisma,
        {} as unknown as JwtService,
        config,
        { hashToken: jest.fn((t: string) => `hash:${t}`) } as unknown as CryptoService,
        { log: jest.fn() } as unknown as AuditService,
      );

      const res = await service.logout('raw-rt', 10, 'member_lakshmi', 'req-1', 'fam-logout-1');
      expect(res).toEqual({ loggedOut: true });
      expect(refreshUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 10, familyId: 'fam-logout-1', revokedAt: null },
        }),
      );
      expect(sessionUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 10, familyId: 'fam-logout-1', endedAt: null },
        }),
      );
    });

    it('rejects concurrent refresh token race with ForbiddenException and revokes entire session family', async () => {
      const refreshUpdateManyTx = jest.fn().mockResolvedValueOnce({ count: 0 }).mockResolvedValue({ count: 1 });
      const sessionUpdateManyTx = jest.fn().mockResolvedValue({ count: 1 });
      const secCreateTx = jest.fn().mockResolvedValue({ id: 1 });

      const prisma = {
        refreshToken: {
          findUnique: jest.fn().mockResolvedValue({
            id: 77,
            userId: 10,
            familyId: 'fam-race-1',
            revokedAt: null,
            expiresAt: new Date(Date.now() + 60_000),
            user: {
              id: 10,
              publicId: 'u-10',
              username: 'member_lakshmi',
              fullName: 'Lakshmi Devi',
              isActive: true,
              deletedAt: null,
              memberId: 101,
              preferredLanguage: 'en',
              userRoles: [],
              geographicScopes: [],
              member: null,
              fieldOfficer: null,
            },
          }),
        },
        $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            refreshToken: { updateMany: refreshUpdateManyTx },
            loginSession: { updateMany: sessionUpdateManyTx },
            securityEvent: { create: secCreateTx },
          }),
        ),
      } as unknown as PrismaService;

      const service = new AuthService(
        prisma,
        { signAsync: jest.fn() } as unknown as JwtService,
        config,
        { hashToken: jest.fn((t: string) => `hash:${t}`) } as unknown as CryptoService,
        { log: jest.fn() } as unknown as AuditService,
      );

      await expect(service.refresh({ refreshToken: 'raw-race-token' })).rejects.toThrow(
        ForbiddenException,
      );
      expect(sessionUpdateManyTx).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { familyId: 'fam-race-1', endedAt: null },
        }),
      );
      expect(secCreateTx).toHaveBeenCalled();
    });

    it('temporarily locks account login when >= 10 recent failed password attempts occurred', async () => {
      const secEventCreate = jest.fn().mockResolvedValue({ id: 1 });
      const prisma = {
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: 10,
            username: 'member_lakshmi',
            isActive: true,
            deletedAt: null,
            lastLoginAt: null,
            passwordHash: 'hash',
            userRoles: [],
            geographicScopes: [],
            member: null,
            fieldOfficer: null,
          }),
        },
        securityEvent: {
          count: jest.fn().mockResolvedValue(10),
          create: secEventCreate,
        },
      } as unknown as PrismaService;

      const service = new AuthService(
        prisma,
        { signAsync: jest.fn() } as unknown as JwtService,
        config,
        { verifyPassword: jest.fn() } as unknown as CryptoService,
        { log: jest.fn() } as unknown as AuditService,
      );

      await expect(
        service.login({ username: 'member_lakshmi', password: 'wrong' }),
      ).rejects.toThrow(ForbiddenException);
      expect(secEventCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ eventType: 'ACCOUNT_LOGIN_LOCKED' }),
        }),
      );
    });
  });
});
