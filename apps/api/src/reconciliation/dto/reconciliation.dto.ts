import { z } from 'zod';

export const runReconciliationSchema = z.object({
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const resolveExceptionSchema = z.object({
  status: z.enum(['RESOLVED', 'ESCALATED']),
  notes: z.string().trim().min(5).max(1000),
});

export type RunReconciliationDto = z.infer<typeof runReconciliationSchema>;
export type ResolveExceptionDto = z.infer<typeof resolveExceptionSchema>;
