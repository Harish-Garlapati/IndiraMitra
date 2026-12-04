import { ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('UsersService', () => {
  const superAdminActor: AuthenticatedContext = {
    userId: 1,
    publicId: 'u-1',
    username: 'superadmin',
    fullName: 'Super Admin',
    roles: ['SUPER_ADMIN'],
    permissions: ['user:manage', 'user:read'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  it('prevents non-SUPER_ADMIN actors from creating SUPER_ADMIN users', async () => {
    const service = new UsersService({} as PrismaService, {} as CryptoService, new GeographyScopeService());
    const nonSuperActor: AuthenticatedContext = { ...superAdminActor, roles: ['HR_ADMIN'] };

    await expect(
      service.createUser(nonSuperActor, {
        username: 'rogue_admin',
        fullName: 'Rogue',
        password: 'StrongPassword123!',
        roleCode: 'SUPER_ADMIN',
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.createUser(nonSuperActor, {
        username: 'rogue_state',
        fullName: 'Rogue State',
        password: 'StrongPassword123!',
        roleCode: 'STATE_ADMIN',
      }),
    ).rejects.toThrow(ForbiddenException);

    const distAdminActor: AuthenticatedContext = {
      ...superAdminActor,
      roles: ['DISTRICT_ADMIN'],
      scopes: [{ scopeLevel: 'DISTRICT', districtId: 1 }],
    };
    await expect(
      service.createUser(distAdminActor, {
        username: 'cross_dist_user',
        fullName: 'Cross District',
        password: 'StrongPassword123!',
        roleCode: 'MANDAL_ADMIN',
        districtId: 2,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('hashes password and assigns role and geographic scope inside transaction', async () => {
    const txMock = {
      user: {
        create: jest.fn().mockResolvedValue({
          id: 99,
          publicId: 'uuid-99',
          username: 'new_mandal_admin',
          fullName: 'New Mandal Admin',
        }),
      },
      userRole: { create: jest.fn().mockResolvedValue({}) },
      userGeographicScope: { create: jest.fn().mockResolvedValue({}) },
    };

    const prisma = {
      role: { findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 4, code: 'MANDAL_ADMIN' }) },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const crypto = { hashPassword: jest.fn().mockResolvedValue('$argon2id$hashed') } as unknown as CryptoService;

    const service = new UsersService(prisma, crypto, new GeographyScopeService());
    const created = await service.createUser(superAdminActor, {
      username: 'new_mandal_admin',
      fullName: 'New Mandal Admin',
      password: 'StrongPassword123!',
      roleCode: 'MANDAL_ADMIN',
      districtId: 1,
      mandalId: 2,
    });

    expect(created.username).toBe('new_mandal_admin');
    expect(crypto.hashPassword).toHaveBeenCalledWith('StrongPassword123!');
    expect(txMock.userGeographicScope.create).toHaveBeenCalledWith({
      data: {
        userId: 99,
        scopeLevel: 'MANDAL',
        stateId: 1,
        districtId: 1,
        mandalId: 2,
      },
    });
  });
});
