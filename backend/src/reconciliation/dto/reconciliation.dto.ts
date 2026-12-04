import { z } from 'zod';

export const runReconciliationSchema = z.object({
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const resolveExceptionSchema = z.object({
  status: z.enum(['RESOLVED', 'ESCALATED']),
  notes: z.string().trim().min(10, 'Resolution notes must include at least 10 characters of verification detail').max(1000),
  evidenceRef: z.string().trim().min(3).max(120).optional(),
});

export const applyHistoricalMigrationSchema = z.object({
  approved: z.literal(true, {
    errorMap: () => ({ message: 'approved must explicitly be true to execute historical migration' }),
  }),
  approvalReference: z
    .string()
    .trim()
    .min(10, 'approvalReference must include a formal governance/change ticket reference (min 10 chars)')
    .max(200),
  expectedManifestHash: z.string().trim().regex(/^[0-9a-fA-F]{64}$/, 'expectedManifestHash must be a 64-char SHA-256 hash'),
});

export type RunReconciliationDto = z.infer<typeof runReconciliationSchema>;
export type ResolveExceptionDto = z.infer<typeof resolveExceptionSchema>;
export type ApplyHistoricalMigrationDto = z.infer<typeof applyHistoricalMigrationSchema>;
