import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CryptoService } from '../common/services/crypto.service';

const createUserSchema = z.object({
  username: z.string().trim().min(3).max(80),
  email: z.string().email().optional(),
  fullName: z.string().trim().min(2).max(150),
  password: z.string().min(8).max(128),
  roleCode: z.string().min(2),
  districtId: z.number().int().positive().optional(),
  mandalId: z.number().int().positive().optional(),
});

const updateSettingSchema = z.object({
  settingKey: z.string().min(2),
  settingValue: z.string().min(1),
});

@ApiTags('Users, Roles & Settings')
@ApiBearerAuth()
@Controller()
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  @RequirePermissions('user:read')
  @Get('users')
  @ApiOperation({ summary: 'List users with roles and geographic scopes (password hashes excluded)' })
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

  @RequirePermissions('user:read')
  @Get('roles')
  async listRoles() {
    return this.prisma.role.findMany({
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
      orderBy: { id: 'asc' },
    });
  }

  @RequirePermissions('user:manage')
  @Post('users')
  async createUser(@Body(new ZodValidationPipe(createUserSchema)) body: z.infer<typeof createUserSchema>) {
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

  @RequirePermissions('settings:manage')
  @Get('settings')
  async getSettings() {
    return this.prisma.systemSetting.findMany({ orderBy: { settingKey: 'asc' } });
  }

  @RequirePermissions('settings:manage')
  @Patch('settings')
  async updateSetting(@Body(new ZodValidationPipe(updateSettingSchema)) body: z.infer<typeof updateSettingSchema>) {
    return this.prisma.systemSetting.upsert({
      where: { settingKey: body.settingKey },
      update: { settingValue: body.settingValue },
      create: { settingKey: body.settingKey, settingValue: body.settingValue, category: 'GENERAL' },
    });
  }

  @RequirePermissions('audit:read')
  @Get('audit-logs')
  @ApiOperation({ summary: 'Retrieve immutable audit trail (restricted to Audit/Finance/Super Admin)' })
  async auditLogs(
    @Query('entityType') entityType?: string,
    @Query('action') action?: string,
    @Query('limit') limit?: string,
  ) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(entityType ? { entityType } : {}),
        ...(action ? { action: { contains: action } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, Number(limit || 100)),
    });
  }
}
