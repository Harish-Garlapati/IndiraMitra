import { UsersService } from './users.service';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';

describe('UsersService', () => {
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

    const service = new UsersService(prisma, crypto);
    const created = await service.createUser({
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
