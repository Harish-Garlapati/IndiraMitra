'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, CheckCircle2, CreditCard, Landmark, Plus, RefreshCw, RotateCcw, Webhook } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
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

export function AdminSavingsView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const [selectedShgId, setSelectedShgId] = useState(1);
  const [reverseTarget, setReverseTarget] = useState<any | null>(null);

  const shgsQuery = useQuery({
    queryKey: ['shgs-select'],
    queryFn: () => apiFetch<{ items: any[] }>('/shgs?limit=30'),
  });
  const ledgerQuery = useQuery({
    queryKey: ['admin-savings-ledger', selectedShgId],
    queryFn: () => apiFetch<any>(`/savings/ledger/${selectedShgId}`),
  });

  const collectMut = useMutation({
    mutationFn: (b: Record<string, unknown>) =>
      apiFetch('/savings/collections', { method: 'POST', body: JSON.stringify(b) }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Collection Posted',
        description: 'Recorded with receipt & balanced double-entry journal.',
      });
      qc.invalidateQueries({ queryKey: ['admin-savings-ledger'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const reverseMut = useMutation({
    mutationFn: (b: Record<string, unknown>) =>
      apiFetch('/savings/adjustments', { method: 'POST', body: JSON.stringify(b) }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Reversal Entry Posted',
        description: 'Original history preserved; offsetting adjustment added.',
      });
      qc.invalidateQueries({ queryKey: ['admin-savings-ledger'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Savings & Double-Entry Ledger"
        description="Immutable transaction history with separate non-destructive reversal entries."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-64"
              value={selectedShgId}
              onChange={(e) => setSelectedShgId(Number(e.target.value))}
              aria-label="Select SHG Ledger"
            >
              {(shgsQuery.data?.items || []).map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            {hasPermission('savings:collect') && (
              <PostCollectionModal
                shgId={selectedShgId}
                members={ledgerQuery.data?.memberAccounts || []}
                onSubmit={(b) => collectMut.mutate(b)}
                loading={collectMut.isPending}
              />
            )}
          </div>
        }
      />

      {ledgerQuery.isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-brand-700" />
                    {ledgerQuery.data?.shg?.name}
                  </CardTitle>
                  <CardDescription>
                    Monthly Savings Target:{' '}
                    <span className="font-mono font-medium">
                      {formatCurrencyINR(ledgerQuery.data?.shg?.monthlySavingsTarget)}
                    </span>{' '}
                    per member
                  </CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    SHG Corpus Balance
                  </p>
                  <p className="font-mono text-[20px] font-semibold text-brand-700 tabular-nums">
                    {formatCurrencyINR(ledgerQuery.data?.corpusAccount?.currentBalance)}
                  </p>
                </div>
              </div>
            </CardHeader>
          </Card>

          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Tx Number</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Type / Method</TableHead>
                  <TableHead align="right">Amount</TableHead>
                  <TableHead align="right">Balance After</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(ledgerQuery.data?.transactions || []).slice(0, 40).map((tx: any) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {tx.transactionNumber}
                    </TableCell>
                    <TableCell className="font-medium text-ink-primary">
                      {tx.member?.fullName || 'Corpus'}
                    </TableCell>
                    <TableCell>
                      <span>
                        {tx.transactionType} • {tx.paymentMethod}
                      </span>
                      <div className="font-mono text-[11px] text-ink-muted">
                        {tx.transactionReference}
                      </div>
                    </TableCell>
                    <TableMoneyCell
                      amount={tx.amount}
                      tone={Number(tx.amount) < 0 ? 'danger' : 'positive'}
                    />
                    <TableMoneyCell amount={tx.balanceAfter} />
                    <TableCell>
                      <StatusBadge
                        status={tx.isReversed ? 'REJECTED' : tx.verificationStatus}
                        label={tx.isReversed ? 'REVERSED' : tx.verificationStatus}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {hasPermission('savings:reverse') &&
                      !tx.isReversed &&
                      tx.transactionType === 'DEPOSIT' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setReverseTarget(tx)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Reverse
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
        </div>
      )}

      <ConfirmDialog
        open={Boolean(reverseTarget)}
        onOpenChange={(open) => !open && setReverseTarget(null)}
        title="Post Financial Reversal Entry"
        description={
          reverseTarget
            ? `This creates an append-only reversal adjustment for ${reverseTarget.transactionNumber} (${formatCurrencyINR(reverseTarget.amount)}) without deleting historical records.`
            : ''
        }
        confirmLabel="Post Reversal"
        loading={reverseMut.isPending}
        onConfirm={() => {
          if (reverseTarget) {
            reverseMut.mutate({
              originalTransactionId: reverseTarget.id,
              adjustmentType: 'REVERSAL',
              amount: reverseTarget.amount,
              reason: 'Authorized ledger correction reversal from Admin console',
              idempotencyKey: `REV-${reverseTarget.id}-${Date.now()}`,
            });
          }
        }}
      />
    </div>
  );
}

function PostCollectionModal({
  shgId,
  members,
  onSubmit,
  loading,
}: {
  shgId: number;
  members: any[];
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('500.00');
  const [method, setMethod] = useState('CASH');
  const [ref, setRef] = useState(() => `ADM-SAV-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Add Savings
        </Button>
      </DialogTrigger>
      <DialogContent title="Record Savings Collection">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId: Number(memberId || members[0]?.memberId),
              amount,
              paymentMethod: method,
              transactionReference: ref,
              collectionDate: new Date().toISOString().slice(0, 10),
              idempotencyKey: `IDEM-ADM-SAV-${crypto.randomUUID()}`,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>Member</Label>
            <Select
              value={memberId || String(members[0]?.memberId || '')}
              onChange={(e) => setMemberId(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.memberId} value={m.memberId}>
                  {m.member?.fullName} ({m.member?.systemMemberCode})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Amount (INR)</Label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div>
              <Label>Method</Label>
              <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </Select>
            </div>
          </div>
          <div>
            <Label required>Transaction Reference</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Post Collection
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminLoansView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();

  const appsQuery = useQuery({
    queryKey: ['admin-loan-apps'],
    queryFn: () => apiFetch<any[]>('/loans/applications'),
  });
  const loansQuery = useQuery({
    queryKey: ['admin-loans'],
    queryFn: () => apiFetch<any[]>('/loans'),
  });

  const approveMut = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'APPROVED' | 'REJECTED' }) =>
      apiFetch(`/loans/applications/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ decision, remarks: `${decision} by authorized loan administrator` }),
      }),
    onSuccess: (_d, vars) => {
      pushToast({ tone: 'success', title: `Application ${vars.decision}` });
      qc.invalidateQueries({ queryKey: ['admin-loan-apps'] });
      qc.invalidateQueries({ queryKey: ['admin-loans'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Action Blocked', description: e.message }),
  });

  const disburseMut = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/loans/${id}/disburse`, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'BANK_TRANSFER',
          disbursementDate: new Date().toISOString().slice(0, 10),
        }),
      }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Loan Disbursed',
        description: 'EMI schedule generated with separated principal and interest.',
      });
      qc.invalidateQueries({ queryKey: ['admin-loans'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const repayMut = useMutation({
    mutationFn: ({ loanId, amount }: { loanId: number; amount: string }) =>
      apiFetch(`/loans/${loanId}/repayments`, {
        method: 'POST',
        body: JSON.stringify({
          loanAccountId: loanId,
          amount,
          paymentMethod: 'BANK_TRANSFER',
          paymentReference: `REP-ADM-${Date.now().toString().slice(-6)}`,
          repaymentDate: new Date().toISOString().slice(0, 10),
          feePortion: '0.00',
          idempotencyKey: `IDEM-REP-${crypto.randomUUID()}`,
        }),
      }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Repayment Posted',
        description: 'Allocated in Fees -> Interest -> Principal order with receipt.',
      });
      qc.invalidateQueries({ queryKey: ['admin-loans'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  if (loansQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Loan Management & Disbursements"
        description="Maker-checker loan approvals, EMI generation, and separated principal/interest balances."
      />

      <section className="space-y-3">
        <h2 className="section-title">Loan Applications Queue</h2>
        {(appsQuery.data || []).length === 0 ? (
          <EmptyState title="No applications" description="No loan applications found in scope." />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Application #</TableHead>
                  <TableHead>Member / SHG</TableHead>
                  <TableHead>Lender Category</TableHead>
                  <TableHead align="right">Requested Principal</TableHead>
                  <TableHead>Resolution Ref</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(appsQuery.data || []).map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {a.applicationNumber}
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-ink-primary">{a.member?.fullName}</p>
                      <p className="text-[11px] text-ink-muted">{a.shg?.name}</p>
                    </TableCell>
                    <TableCell>{a.lenderCategory.replace(/_/g, ' ')}</TableCell>
                    <TableMoneyCell amount={a.requestedPrincipal} />
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {a.groupResolutionRef}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={a.status} />
                    </TableCell>
                    <TableCell align="right">
                      {hasPermission('loan:approve') && a.status === 'SUBMITTED' ? (
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            loading={approveMut.isPending}
                            onClick={() => approveMut.mutate({ id: a.id, decision: 'APPROVED' })}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            loading={approveMut.isPending}
                            onClick={() => approveMut.mutate({ id: a.id, decision: 'REJECTED' })}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[12px] text-ink-muted">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <Landmark className="h-4 w-4 text-brand-700" /> Loan Accounts Portfolio
        </h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Loan #</TableHead>
                <TableHead>Member / SHG</TableHead>
                <TableHead align="right">Sanctioned</TableHead>
                <TableHead align="right">Out. Principal</TableHead>
                <TableHead align="right">Out. Interest</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(loansQuery.data || []).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {l.loanNumber}
                  </TableCell>
                  <TableCell>
                    <p className="font-semibold text-ink-primary">{l.member?.fullName}</p>
                    <p className="text-[11px] text-ink-muted">{l.shg?.name}</p>
                  </TableCell>
                  <TableMoneyCell amount={l.sanctionedPrincipal} />
                  <TableMoneyCell amount={l.outstandingPrincipal} tone="warning" />
                  <TableMoneyCell amount={l.outstandingInterest} />
                  <TableCell>
                    <StatusBadge status={l.status} />
                  </TableCell>
                  <TableCell align="right">
                    <div className="inline-flex gap-1.5">
                      {hasPermission('loan:disburse') && l.status === 'SANCTIONED' && (
                        <Button
                          size="sm"
                          loading={disburseMut.isPending}
                          onClick={() => disburseMut.mutate(l.id)}
                        >
                          Disburse &amp; Gen EMI
                        </Button>
                      )}
                      {hasPermission('loan:repay') && ['ACTIVE', 'OVERDUE'].includes(l.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={repayMut.isPending}
                          onClick={() =>
                            repayMut.mutate({
                              loanId: l.id,
                              amount: l.schedules?.[0]?.installments?.[0]?.totalDue || '2000.00',
                            })
                          }
                        >
                          Post Next EMI
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </section>
    </div>
  );
}

export function AdminEmiView() {
  const { data: loans, isLoading } = useQuery({
    queryKey: ['admin-loans'],
    queryFn: () => apiFetch<any[]>('/loans'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="EMI Monitoring & Overdue Watch"
        description="Installment-level tracking across all active and overdue loan accounts."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Loan #</TableHead>
              <TableHead>Member</TableHead>
              <TableHead>Lender</TableHead>
              <TableHead align="right">Out. Principal</TableHead>
              <TableHead align="right">Out. Interest</TableHead>
              <TableHead>Next Installment</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(loans || []).map((l) => {
              const nextInst = l.schedules?.[0]?.installments?.[0];
              return (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {l.loanNumber}
                  </TableCell>
                  <TableCell className="font-semibold">{l.member?.fullName}</TableCell>
                  <TableCell className="text-ink-secondary">{l.lenderName}</TableCell>
                  <TableMoneyCell amount={l.outstandingPrincipal} tone="warning" />
                  <TableMoneyCell amount={l.outstandingInterest} />
                  <TableCell>
                    {nextInst ? (
                      <div className="text-[12px]">
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrencyINR(nextInst.totalDue)}
                        </span>{' '}
                        <span className="text-ink-muted">
                          (#{nextInst.installmentNumber} • {formatDateShort(nextInst.dueDate)})
                        </span>
                      </div>
                    ) : (
                      <span className="text-[12px] text-emerald-700 font-medium">
                        No pending EMIs
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={nextInst?.status || l.status} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}

export function AdminPaymentsView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const paymentsQuery = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => apiFetch<any[]>('/payments'),
  });
  const runsQuery = useQuery({
    queryKey: ['admin-recon-runs'],
    queryFn: () => apiFetch<any[]>('/reconciliation/runs'),
  });
  const excQuery = useQuery({
    queryKey: ['admin-recon-exc'],
    queryFn: () => apiFetch<any[]>('/reconciliation/exceptions'),
  });

  const runReconMut = useMutation({
    mutationFn: () =>
      apiFetch('/reconciliation/runs', {
        method: 'POST',
        body: JSON.stringify({ periodStart: '2026-01-01', periodEnd: '2026-12-31' }),
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Reconciliation Completed' });
      qc.invalidateQueries({ queryKey: ['admin-recon-runs'] });
      qc.invalidateQueries({ queryKey: ['admin-recon-exc'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const webhookSimMut = useMutation({
    mutationFn: (p: any) =>
      apiFetch('/payments/webhook', {
        method: 'POST',
        body: JSON.stringify({
          providerName: 'SANDBOX_UPI',
          providerEventId: `EVT-SBX-${p.paymentReference}-${Date.now().toString().slice(-4)}`,
          eventType: 'PAYMENT_CAPTURED',
          paymentRef: p.paymentReference,
          amount: p.amount,
        }),
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Sandbox Webhook Confirmed' });
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const resolveExcMut = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/reconciliation/exceptions/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ status: 'RESOLVED', notes: 'Verified and reconciled by Finance Admin' }),
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Exception Resolved' });
      qc.invalidateQueries({ queryKey: ['admin-recon-exc'] });
    },
  });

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
              onClick={() => runReconMut.mutate()}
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
                        onClick={() => webhookSimMut.mutate(p)}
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
                    onClick={() => resolveExcMut.mutate(ex.id)}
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

export function AdminBankLinkageView() {
  const { data, isLoading } = useQuery({
    queryKey: ['shgs-bank-linkage'],
    queryFn: () => apiFetch<{ items: any[] }>('/shgs?limit=30'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Bank Linkage Registry"
        description="Corpus savings and active bank-linked credit counts across SHGs."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>SHG Code</TableHead>
              <TableHead>SHG Name</TableHead>
              <TableHead align="right">Corpus Savings</TableHead>
              <TableHead align="right">Active Loans</TableHead>
              <TableHead>Linkage Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.items || []).map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-mono text-[12px] text-ink-secondary">
                  {s.groupCode}
                </TableCell>
                <TableCell className="font-semibold text-ink-primary">{s.name}</TableCell>
                <TableMoneyCell
                  amount={s.savingsAccounts?.[0]?.currentBalance || 0}
                  tone="positive"
                />
                <TableCell align="right" className="font-mono tabular-nums">
                  {s._count?.loanAccounts || 0}
                </TableCell>
                <TableCell>
                  <StatusBadge status={s.verificationStatus} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
