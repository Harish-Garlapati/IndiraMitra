import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

const PRIVILEGED_STATEWIDE_ROLES = new Set([
  'SUPER_ADMIN',
  'STATE_ADMIN',
  'FINANCE_ADMIN',
  'LOAN_ADMIN',
  'SCHEME_ADMIN',
  'AUDIT_ADMIN',
  'BUSINESS_ADMIN',
  'HR_ADMIN',
]);

export const createUserSchema = z.object({
  username: z.string().trim().min(3).max(80),
  email: z.string().email().optional(),
  fullName: z.string().trim().min(2).max(150),
  password: z.string().min(8).max(128),
  roleCode: z.string().min(2),
  districtId: z.number().int().positive().optional(),
  mandalId: z.number().int().positive().optional(),
});

export type CreateUserDto = z.infer<typeof createUserSchema>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async listUsers(actor?: AuthenticatedContext) {
    let where: Prisma.UserWhereInput = { deletedAt: null };
    if (actor && !this.geoScope.hasStatewideAccess(actor)) {
      const districtIds = actor.scopes.map((s) => s.districtId).filter((v): v is number => Boolean(v));
      const mandalIds = actor.scopes.map((s) => s.mandalId).filter((v): v is number => Boolean(v));
      const shgIds = actor.scopes.map((s) => s.shgId).filter((v): v is number => Boolean(v));
      const scopeFilters: Prisma.UserGeographicScopeWhereInput[] = [];
      if (districtIds.length) scopeFilters.push({ districtId: { in: districtIds } });
      if (mandalIds.length) scopeFilters.push({ mandalId: { in: mandalIds } });
      if (shgIds.length) scopeFilters.push({ shgId: { in: shgIds } });
      where =
        scopeFilters.length > 0
          ? { deletedAt: null, geographicScopes: { some: { OR: scopeFilters } } }
          : { id: actor.userId };
    }

    return this.prisma.user.findMany({
      where,
      select: {
        id: true,
        publicId: true,
        username: true,
        email: true,
        fullName: true,
        fullNameTe: true,
        phoneMasked: true,
        preferredLanguage: true,
        isActive: true,
        isDemoAccount: true,
        lastLoginAt: true,
        userRoles: { include: { role: { select: { code: true, name: true } } } },
        geographicScopes: {
          include: {
            state: { select: { name: true } },
            district: { select: { name: true } },
            mandal: { select: { name: true } },
            village: { select: { name: true } },
          },
        },
      },
      orderBy: { id: 'asc' },
    });
  }

  async listRoles() {
    return this.prisma.role.findMany({
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
      orderBy: { id: 'asc' },
    });
  }

  async createUser(actor: AuthenticatedContext, body: CreateUserDto) {
    if (!actor.roles.includes('SUPER_ADMIN') && PRIVILEGED_STATEWIDE_ROLES.has(body.roleCode)) {
      throw new ForbiddenException('Only SUPER_ADMIN may provision privileged statewide roles');
    }

    const actorStatewide = this.geoScope.hasStatewideAccess(actor);
    if (!actorStatewide) {
      if (!body.districtId && !body.mandalId) {
        throw new ForbiddenException('Non-statewide administrators must specify a district or mandal scope');
      }
      const allowedScope = actor.scopes.some(
        (s) =>
          (s.scopeLevel === 'DISTRICT' && s.districtId === body.districtId) ||
          (s.scopeLevel === 'MANDAL' && s.mandalId === body.mandalId),
      );
      if (!allowedScope) {
        throw new ForbiddenException('Cannot provision user outside your assigned geographic scope');
      }
    }

    const hash = await this.crypto.hashPassword(body.password);
    const role = await this.prisma.role.findUniqueOrThrow({ where: { code: body.roleCode } });

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: body.username,
          email: body.email ?? null,
          fullName: body.fullName,
          phoneMasked: 'XXXXXX0000',
          passwordHash: hash,
          isDemoAccount: true,
        },
        select: { id: true, publicId: true, username: true, fullName: true },
      });
      await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
      await tx.userGeographicScope.create({
        data: {
          userId: user.id,
          scopeLevel: body.mandalId ? 'MANDAL' : body.districtId ? 'DISTRICT' : 'STATE',
          stateId: 1,
          districtId: body.districtId ?? null,
          mandalId: body.mandalId ?? null,
        },
      });
      return user;
    });
  }
}
