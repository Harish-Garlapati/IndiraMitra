import { z } from 'zod';

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_ENV: z.string().trim().min(1).default('local'),
  LOG_LEVEL: z.enum(['debug', 'log', 'warn', 'error']).default('debug'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().trim().default('/api/v1'),
  CORS_ORIGINS: z
    .string()
    .trim()
    .min(1)
    .default('http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001'),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, 'DATABASE_URL is required')
    .refine(
      (val) => val.startsWith('mysql://') || val.startsWith('postgresql://') || val.startsWith('postgres://'),
      'DATABASE_URL must be a valid mysql:// or postgresql:// connection URI',
    ),
  JWT_ACCESS_SECRET: z
    .string()
    .trim()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .trim()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL: z.string().trim().min(2).default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  PII_ENCRYPTION_KEY: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{64}$/, 'PII_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)'),
  WEBHOOK_SIMULATION_SECRET: z
    .string()
    .trim()
    .min(16, 'WEBHOOK_SIMULATION_SECRET must be at least 16 characters'),
  PAYMENT_WEBHOOK_SECRET: z.string().trim().min(16).optional(),
  ENABLE_SWAGGER: z.enum(['true', 'false']).optional(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(1),
  THROTTLE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(300),
  AUTH_THROTTLE_LIMIT: z.coerce.number().int().positive().default(25),
  INTEGRATION_MODE: z.enum(['mock', 'sandbox', 'authorized_live']).default('mock'),
}).superRefine((cfg, ctx) => {
  if (cfg.INTEGRATION_MODE === 'authorized_live' && !cfg.PAYMENT_WEBHOOK_SECRET) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['PAYMENT_WEBHOOK_SECRET'],
      message: 'PAYMENT_WEBHOOK_SECRET is required when INTEGRATION_MODE is authorized_live',
    });
  }
});

export type ApiEnvConfig = z.infer<typeof apiEnvSchema>;

export function validateEnv(rawConfig: Record<string, unknown>): ApiEnvConfig {
  const result = apiEnvSchema.safeParse(rawConfig);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Environment configuration validation failed: ${formatted}`);
  }
  return result.data;
}
