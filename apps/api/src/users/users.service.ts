import { ForbiddenException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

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
  ) {}

  async listUsers() {
    return this.prisma.user.findMany({
      where: { deletedAt: null },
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
    if (!actor.roles.includes('SUPER_ADMIN') && body.roleCode === 'SUPER_ADMIN') {
      throw new ForbiddenException('Only SUPER_ADMIN may provision SUPER_ADMIN accounts');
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
