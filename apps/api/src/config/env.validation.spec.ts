import { validateEnv } from './env.validation';

describe('API Environment Validation', () => {
  const validEnv = {
    NODE_ENV: 'development',
    DATABASE_URL: 'mysql://root@localhost:3306/sakhi_setu',
    JWT_ACCESS_SECRET: 'a'.repeat(64),
    JWT_REFRESH_SECRET: 'b'.repeat(64),
    PII_ENCRYPTION_KEY: '0123456789abcdef'.repeat(4),
    WEBHOOK_SIMULATION_SECRET: 'c'.repeat(32),
  };

  it('parses valid environment configuration and applies typed defaults', () => {
    const parsed = validateEnv(validEnv);
    expect(parsed.API_PORT).toBe(4000);
    expect(parsed.JWT_REFRESH_TTL_DAYS).toBe(7);
    expect(parsed.THROTTLE_LIMIT).toBe(300);
    expect(parsed.INTEGRATION_MODE).toBe('mock');
  });

  it('rejects missing DATABASE_URL or weak secrets fail-fast', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        JWT_ACCESS_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);

    expect(() =>
      validateEnv({
        ...validEnv,
        PII_ENCRYPTION_KEY: 'not-64-hex',
      }),
    ).toThrow(/PII_ENCRYPTION_KEY/);

    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_URL: '',
      }),
    ).toThrow(/DATABASE_URL/);

    expect(() =>
      validateEnv({
        ...validEnv,
        INTEGRATION_MODE: 'authorized_live',
      }),
    ).toThrow(/PAYMENT_WEBHOOK_SECRET/);
  });
});
