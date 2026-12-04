'use client';

import React from 'react';
import { CheckCircle2, CreditCard, RefreshCw, Webhook } from 'lucide-react';
import {
  useAuth,
  usePayments,
  useReconciliationExceptions,
  useReconciliationRuns,
  useResolveReconciliationException,
  useRunReconciliation,
  useSimulateWebhook,
} from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableMoneyCell,
  TableRow,
} from '@/components/ui/data-table';

export function AdminPaymentsView() {
  const { hasPermission } = useAuth();
  const paymentsQuery = usePayments();
  const runsQuery = useReconciliationRuns();
  const excQuery = useReconciliationExceptions();

  const runReconMut = useRunReconciliation();
  const webhookSimMut = useSimulateWebhook();
  const resolveExcMut = useResolveReconciliationException();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Reconciliation Engine"
        description="Sandbox provider webhook verification, expected vs confirmed matching, and exception resolution."
        actions={
          hasPermission('payment:reconcile') && (
            <Button
              size="sm"
              loading={runReconMut.isPending}
              onClick={() =>
                runReconMut.mutate({ periodStart: '2026-01-01', periodEnd: '2026-12-31' })
              }
            >
              <RefreshCw className="h-3.5 w-3.5" /> Run Reconciliation
            </Button>
          )
        }
      />

      <section className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-brand-700" /> Payment Records
        </h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Payment #</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead align="right">Amount</TableHead>
                <TableHead>Payment Status</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead align="right">Sandbox Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(paymentsQuery.data || []).map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {p.paymentNumber}
                  </TableCell>
                  <TableCell className="font-mono text-[12px]">{p.paymentReference}</TableCell>
                  <TableMoneyCell amount={p.amount} />
                  <TableCell>
                    <StatusBadge status={p.paymentStatus} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.verificationStatus} />
                  </TableCell>
                  <TableCell align="right">
                    {p.paymentStatus === 'RECORDED_PENDING_CONFIRMATION' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={webhookSimMut.isPending}
                        onClick={() =>
                          webhookSimMut.mutate({
                            providerName: 'SANDBOX_UPI',
                            providerEventId: `EVT-SBX-${p.paymentReference}-${Date.now().toString().slice(-4)}`,
                            eventType: 'PAYMENT_CAPTURED',
                            paymentRef: p.paymentReference,
                            amount: String(p.amount),
                          })
                        }
                      >
                        <Webhook className="h-3.5 w-3.5" /> Simulate Webhook
                      </Button>
                    ) : (
                      <span className="text-[12px] text-ink-muted">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Reconciliation Runs</CardTitle>
            <CardDescription>Expected vs confirmed monetary totals</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-[13px]">
            {(runsQuery.data || []).map((r) => (
              <div key={r.id} className="rounded-lg border border-line bg-surface-subtle p-3.5">
                <div className="flex items-center justify-between font-semibold">
                  <span className="font-mono text-[12px]">{r.runNumber}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1.5 text-[12px] text-ink-secondary tabular-nums">
                  Expected: {formatCurrencyINR(r.expectedTotal)} • Confirmed:{' '}
                  {formatCurrencyINR(r.confirmedTotal)} • Variance:{' '}
                  <strong className="text-ink-primary">{formatCurrencyINR(r.varianceAmount)}</strong>
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Exception Queue</CardTitle>
            <CardDescription>Unmatched references and unconfirmed receipts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-[13px]">
            {(excQuery.data || []).map((ex) => (
              <div
                key={ex.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold">{ex.paymentRef}</span>
                    <StatusBadge status={ex.status} />
                  </div>
                  <p className="mt-1 text-[12px] text-ink-muted">
                    {ex.exceptionType}: {ex.resolutionNotes}
                  </p>
                </div>
                {hasPermission('payment:reconcile') && ex.status === 'OPEN' && (
                  <Button
                    size="sm"
                    variant="success"
                    loading={resolveExcMut.isPending}
                    onClick={() =>
                      resolveExcMut.mutate({
                        id: ex.id,
                        payload: {
                          status: 'RESOLVED',
                          notes: 'Verified and reconciled by Finance Admin',
                        },
                      })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
