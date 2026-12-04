import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';
import { CryptoService } from './crypto.service';
import { AuthenticatedContext, GeographyScopeService } from './geography-scope.service';
import { PermissionsGuard } from '../guards/permissions.guard';
import { BankAdapter } from '../../integrations/adapters/bank.adapter';

describe('Security Controls Regression Suite', () => {
  const validHexKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const mockConfig = {
    getOrThrow: jest.fn((key: string) => {
      if (key === 'PII_ENCRYPTION_KEY') return validHexKey;
      if (key === 'WEBHOOK_SIMULATION_SECRET') return 'test-webhook-secret-key-123456';
      throw new Error(`Unexpected config key: ${key}`);
    }),
  } as unknown as ConfigService;

  it('hashes and verifies passwords with Argon2id and rejects tampered hashes safely', async () => {
    const cryptoSvc = new CryptoService(mockConfig);
    const hash = await cryptoSvc.hashPassword('StrongDemoPass!99');

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await cryptoSvc.verifyPassword(hash, 'StrongDemoPass!99')).toBe(true);
    expect(await cryptoSvc.verifyPassword(hash, 'WrongPassword')).toBe(false);
    expect(await cryptoSvc.verifyPassword('malformed-hash', 'anything')).toBe(false);
  });

  it('encrypts PII fields with AES-256-GCM using unique IVs and rejects ciphertext tampering', () => {
    const cryptoSvc = new CryptoService(mockConfig);
    const encA = cryptoSvc.encryptField('9876543210');
    const encB = cryptoSvc.encryptField('9876543210');

    expect(encA).not.toBe(encB);
    expect(cryptoSvc.decryptField(encA)).toBe('9876543210');
    expect(cryptoSvc.decryptField(encB)).toBe('9876543210');

    const parts = encA.split(':');
    const flippedCipher = `${parts[0]}:${parts[1]}:${parts[2].slice(0, -2)}00`;
    expect(() => cryptoSvc.decryptField(flippedCipher)).toThrow();
  });

  it('enforces geographic scope filters for district/shg users and denies empty-scope non-statewide users', () => {
    const geoScope = new GeographyScopeService();

    const emptyUser: AuthenticatedContext = {
      userId: 50,
      publicId: 'u-empty',
      username: 'empty_user',
      fullName: 'Empty Scope User',
      roles: ['FIELD_OFFICER'],
      permissions: ['shg:read'],
      scopes: [],
    };
    expect(geoScope.buildShgWhere(emptyUser)).toEqual({ id: -1 });

    const districtUser: AuthenticatedContext = {
      ...emptyUser,
      roles: ['DISTRICT_ADMIN'],
      scopes: [{ scopeLevel: 'DISTRICT', districtId: 2 }],
    };
    expect(geoScope.buildShgWhere(districtUser)).toEqual({
      deletedAt: null,
      OR: [{ districtId: 2 }],
    });

    const financeUser: AuthenticatedContext = {
      ...emptyUser,
      roles: ['FINANCE_ADMIN'],
      scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
    };
    expect(geoScope.hasStatewideAccess(financeUser)).toBe(true);
    expect(geoScope.buildShgWhere(financeUser)).toEqual({ deletedAt: null });
  });

  it('denies unauthenticated or under-privileged access via PermissionsGuard while allowing SUPER_ADMIN', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === 'isPublic') return false;
        if (key === 'permissions') return ['audit:read'];
        return undefined;
      }),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    const makeCtx = (user?: Partial<AuthenticatedContext>) =>
      ({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user }),
        }),
      }) as unknown as ExecutionContext;

    expect(() => guard.canActivate(makeCtx(undefined))).toThrow(ForbiddenException);
    expect(() =>
      guard.canActivate(makeCtx({ roles: ['SHG_MEMBER'], permissions: ['dashboard:view'] })),
    ).toThrow(ForbiddenException);
    expect(guard.canActivate(makeCtx({ roles: ['SUPER_ADMIN'], permissions: [] }))).toBe(true);
    expect(
      guard.canActivate(makeCtx({ roles: ['AUDIT_ADMIN'], permissions: ['audit:read'] })),
    ).toBe(true);
  });

  it('prevents non-sandbox integration execution inside adapter base class', async () => {
    const adapter = new BankAdapter();
    expect(adapter.supportedMode).toBe('MOCK_SANDBOX');
    await expect(
      adapter.executeSandboxSync({
        providerCode: 'BANK_NEFT',
        providerName: 'Partner Bank',
        adapterMode: 'AUTHORIZED_LIVE',
        shgCount: 15,
        requestedByUserId: 1,
      }),
    ).rejects.toThrow(ForbiddenException);
  });
});
