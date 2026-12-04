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

export type RunReconciliationDto = z.infer<typeof runReconciliationSchema>;
export type ResolveExceptionDto = z.infer<typeof resolveExceptionSchema>;
