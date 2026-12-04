'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Banknote,
  Building2,
  Calendar,
  CreditCard,
  Download,
  Landmark,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import { Alert } from '@/components/ui/alert';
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

export type MemberSection =
  | 'home'
  | 'shg'
  | 'savings'
  | 'loans'
  | 'payments'
  | 'meetings'
  | 'schemes'
  | 'business'
  | 'training'
  | 'grievances'
  | 'notifications'
  | 'profile';

interface MemberDashboardPayload {
  member: {
    id: number;
    publicId: string;
    systemMemberCode: string;
    fullName: string;
    fullNameTe?: string;
    membershipStatus: string;
    verificationStatus: string;
    phoneMasked: string;
  };
  shg: {
    id: number;
    groupCode: string;
    name: string;
    nameTe?: string;
    classification: string;
    formationDate: string;
    monthlySavingsTarget: string;
    verificationStatus: string;
    district: { name: string };
    mandal: { name: string };
    village?: { name: string } | null;
    panchayat?: { name: string } | null;
    ulb?: { name: string } | null;
    leadership: { designation: string; member: { fullName: string; systemMemberCode: string } }[];
  } | null;
  summary: {
    totalSavings: string;
    activeLoansCount: number;
    outstandingLoanBalance: string;
    nextEmi: {
      installmentNumber: number;
      dueDate: string;
      totalDue: string;
      principalDue: string;
      interestDue: string;
      loanNumber: string;
      lenderName: string;
      status: string;
    } | null;
  };
  recentSavingsTx: {
    id: number;
    transactionNumber: string;
    transactionType: string;
    amount: string;
    balanceAfter: string;
    paymentMethod: string;
    transactionReference: string;
    transactionDate: string;
    verificationStatus: string;
    receipt?: { receiptNumber: string; verificationCode: string } | null;
  }[];
  recentPayments: {
    id: number;
    paymentNumber: string;
    purposeType: string;
    amount: string;
    paymentMethod: string;
    paymentReference: string;
    paymentStatus: string;
    verificationStatus: string;
    createdAt: string;
  }[];
  upcomingMeetings: {
    id: number;
    meetingCode: string;
    title: string;
    scheduledAt: string;
    venue: string;
    status: string;
  }[];
  schemeApplications: {
    id: number;
    applicationNumber: string;
    status: string;
    departmentVerification: string;
    submittedAt: string;
    scheme: { code: string; name: string; nameTe?: string };
  }[];
  trainingEnrollments: {
    id: number;
    progressPercent: number;
    status: string;
    course: { id: number; code: string; title: string; durationHours: number };
    certificate?: { certificateNumber: string; issuedAt: string } | null;
  }[];
  grievances: {
    id: number;
    ticketNumber: string;
    category: string;
    priority: string;
    subject: string;
    status: string;
    createdAt: string;
  }[];
  notifications: {
    id: number;
    category: string;
    title: string;
    titleTe?: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }[];
}

export function MemberPortal({ section }: { section: MemberSection }) {
  const { user, hasPermission } = useAuth();
  const { lang } = useI18n();
  const { pushToast } = useToast();
  const qc = useQueryClient();

  const dashQuery = useQuery({
    queryKey: ['member-dashboard', user?.username],
    queryFn: () => apiFetch<MemberDashboardPayload>('/reports/member-dashboard'),
  });

  const memberId = dashQuery.data?.member?.id;
  const shgId = dashQuery.data?.shg?.id;

  const shgDetailQuery = useQuery({
    queryKey: ['member-shg-detail', shgId],
    queryFn: () => apiFetch<any>(`/shgs/${shgId}`),
    enabled: Boolean(shgId) && (section === 'shg' || section === 'savings'),
  });

  const passbookQuery = useQuery({
    queryKey: ['member-passbook', memberId],
    queryFn: () => apiFetch<any>(`/savings/member/${memberId}`),
    enabled: Boolean(memberId) && section === 'savings',
  });

  const loansQuery = useQuery({
    queryKey: ['member-loans', shgId],
    queryFn: () => apiFetch<any[]>('/loans'),
    enabled: section === 'loans',
  });

  const loanAppsQuery = useQuery({
    queryKey: ['member-loan-apps', shgId],
    queryFn: () => apiFetch<any[]>('/loans/applications'),
    enabled: section === 'loans',
  });

  const paymentsQuery = useQuery({
    queryKey: ['member-payments'],
    queryFn: () => apiFetch<any[]>('/payments'),
    enabled: section === 'payments',
  });

  const meetingsQuery = useQuery({
    queryKey: ['member-meetings', shgId],
    queryFn: () => apiFetch<any[]>(`/meetings?shgId=${shgId}`),
    enabled: Boolean(shgId) && section === 'meetings',
  });

  const schemesQuery = useQuery({
    queryKey: ['schemes-catalogue'],
    queryFn: () => apiFetch<any[]>('/schemes'),
    enabled: section === 'schemes',
  });

  const businessesQuery = useQuery({
    queryKey: ['businesses-list'],
    queryFn: () => apiFetch<any[]>('/businesses'),
    enabled: section === 'business',
  });

  const coursesQuery = useQuery({
    queryKey: ['training-courses'],
    queryFn: () => apiFetch<any[]>('/training/courses'),
    enabled: section === 'training',
  });

  const grievancesQuery = useQuery({
    queryKey: ['member-grievances'],
    queryFn: () => apiFetch<any[]>('/grievances'),
    enabled: section === 'grievances',
  });

  const memberProfileQuery = useQuery({
    queryKey: ['member-profile-full', memberId],
    queryFn: () => apiFetch<any>(`/members/${memberId}`),
    enabled: Boolean(memberId) && section === 'profile',
  });

  const savingsMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/savings/collections', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Savings Recorded',
        description: 'Posted to ledger with verifiable receipt code.',
      });
      qc.invalidateQueries({ queryKey: ['member-dashboard'] });
      qc.invalidateQueries({ queryKey: ['member-passbook'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const loanAppMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/loans', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Loan Request Submitted',
        description: 'Group resolution reference recorded for authorized review.',
      });
      qc.invalidateQueries({ queryKey: ['member-loan-apps'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const paymentMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/payments', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({
        tone: 'info',
        title: 'Payment Reference Recorded',
        description: 'Status remains Pending Confirmation until verified.',
      });
      qc.invalidateQueries({ queryKey: ['member-payments'] });
      qc.invalidateQueries({ queryKey: ['member-dashboard'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const schemeApplyMut = useMutation({
    mutationFn: (schemeId: number) =>
      apiFetch('/schemes/applications', {
        method: 'POST',
        body: JSON.stringify({ schemeId, shgId, memberId, consentGranted: true }),
      }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Scheme Application Submitted',
        description: 'Awaiting authorized department verification.',
      });
      qc.invalidateQueries({ queryKey: ['member-dashboard'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const enrollMut = useMutation({
    mutationFn: (courseId: number) =>
      apiFetch('/training/enroll', { method: 'POST', body: JSON.stringify({ courseId, memberId }) }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Enrolled in Training Course' });
      qc.invalidateQueries({ queryKey: ['member-dashboard'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const grievanceMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/grievances', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Grievance Ticket Created' });
      qc.invalidateQueries({ queryKey: ['member-grievances'] });
      qc.invalidateQueries({ queryKey: ['member-dashboard'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  if (dashQuery.isLoading) return <LoadingState />;
  if (dashQuery.isError || !dashQuery.data) {
    return (
      <ErrorState
        message={(dashQuery.error as Error)?.message || 'Failed to load member portal'}
        onRetry={() => dashQuery.refetch()}
      />
    );
  }

  const data = dashQuery.data;
  const { member, shg, summary } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* HOME DASHBOARD */}
      {section === 'home' && (
        <>
          <PageHeader
            title={`Welcome, ${lang === 'te' && member.fullNameTe ? member.fullNameTe : member.fullName}`}
            description={`Member ID: ${member.systemMemberCode} • SHG: ${shg?.name || '—'} (${shg?.groupCode || '—'})`}
            badge={
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={member.membershipStatus} />
                <StatusBadge status={member.verificationStatus} />
                <StatusBadge status="DEMO" label="Demo Profile" />
              </div>
            }
            actions={
              <div className="flex flex-wrap gap-2">
                <Link href="/member/savings">
                  <Button size="sm" variant="outline">View Passbook</Button>
                </Link>
                <Link href="/member/loans">
                  <Button size="sm">Loans &amp; EMI</Button>
                </Link>
              </div>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Accumulated Savings"
              value={formatCurrencyINR(summary.totalSavings)}
              subtitle={`Monthly Target: ${formatCurrencyINR(shg?.monthlySavingsTarget || '0')}`}
              icon={Banknote}
              tone="emerald"
            />
            <StatCard
              title="Active Loans"
              value={summary.activeLoansCount}
              subtitle="SHG / Bank / Stree Nidhi"
              icon={Landmark}
              tone="navy"
            />
            <StatCard
              title="Outstanding Balance"
              value={formatCurrencyINR(summary.outstandingLoanBalance)}
              subtitle="Principal + Interest"
              icon={CreditCard}
              tone="amber"
            />
            <StatCard
              title="Next EMI Due"
              value={summary.nextEmi ? formatCurrencyINR(summary.nextEmi.totalDue) : 'No EMI Due'}
              subtitle={
                summary.nextEmi
                  ? `Due ${formatDateShort(summary.nextEmi.dueDate)} • #${summary.nextEmi.installmentNumber}`
                  : 'All caught up'
              }
              icon={Calendar}
              tone={summary.nextEmi?.status === 'OVERDUE' ? 'rose' : 'sky'}
              badge={summary.nextEmi ? <StatusBadge status={summary.nextEmi.status} /> : undefined}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Savings &amp; Receipts</CardTitle>
                <CardDescription>Traceable ledger deposits with receipt verification codes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.recentSavingsTx.length === 0 ? (
                  <p className="text-[13px] text-ink-muted">No savings transactions recorded yet.</p>
                ) : (
                  data.recentSavingsTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-subtle p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ink-primary">
                          {tx.transactionType} • {tx.paymentMethod}
                        </p>
                        <p className="truncate font-mono text-[11px] text-ink-muted">
                          {tx.transactionNumber} • {formatDateShort(tx.transactionDate)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-[14px] font-semibold text-emerald-800 tabular-nums">
                          +{formatCurrencyINR(tx.amount)}
                        </p>
                        <StatusBadge status={tx.verificationStatus} />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Meetings &amp; Scheme Updates</CardTitle>
                <CardDescription>Upcoming group meetings and active scheme tracking</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.upcomingMeetings.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink-primary">{m.title}</p>
                      <p className="truncate text-[12px] text-ink-muted">
                        {formatDateShort(m.scheduledAt)} • {m.venue}
                      </p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                ))}
                {data.schemeApplications.slice(0, 2).map((sa) => (
                  <div
                    key={sa.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink-primary">
                        {sa.scheme.name}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {sa.applicationNumber}
                      </p>
                    </div>
                    <StatusBadge status={sa.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* MY SHG */}
      {section === 'shg' && (
        <div className="space-y-5">
          <PageHeader
            title={shg?.name || 'My SHG'}
            description={`Group Code: ${shg?.groupCode} • ${shg?.classification} • ${shg?.village?.name || shg?.ulb?.name}, ${shg?.mandal?.name}, ${shg?.district?.name}`}
            badge={shg ? <StatusBadge status={shg.verificationStatus} /> : undefined}
          />

          <section className="space-y-3">
            <h2 className="section-title">SHG Office Bearers</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(shg?.leadership || []).map((l, idx) => (
                <Card key={idx}>
                  <CardContent className="p-4">
                    <StatusBadge status="ACTIVE" label={l.designation} />
                    <p className="mt-2.5 text-[15px] font-semibold text-ink-primary">
                      {l.member.fullName}
                    </p>
                    <p className="mt-0.5 font-mono text-[12px] text-ink-muted">
                      {l.member.systemMemberCode}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="section-title">Member Roster (Privacy-Protected)</h2>
            {shgDetailQuery.isLoading ? (
              <LoadingState />
            ) : (
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Member Code</TableHead>
                      <TableHead>Full Name</TableHead>
                      <TableHead>Group Role</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(shgDetailQuery.data?.memberships || []).map((ms: any) => (
                      <TableRow key={ms.id}>
                        <TableCell className="font-mono text-[12px] text-ink-secondary">
                          {ms.member.systemMemberCode}
                        </TableCell>
                        <TableCell className="font-semibold text-ink-primary">
                          {ms.member.fullName}
                        </TableCell>
                        <TableCell>{ms.roleInGroup}</TableCell>
                        <TableCell>
                          <StatusBadge status={ms.member.verificationStatus} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </section>
        </div>
      )}

      {/* SAVINGS PASSBOOK */}
      {section === 'savings' && (
        <div className="space-y-5">
          <PageHeader
            title="Digital Savings Passbook"
            description="Every savings entry creates an immutable ledger transaction and verifiable receipt code."
            actions={
              <div className="flex flex-wrap gap-2">
                {hasPermission('savings:collect') && shgId && memberId && (
                  <RecordSavingsModal
                    shgId={shgId}
                    memberId={memberId}
                    defaultAmount={shg?.monthlySavingsTarget || '500.00'}
                    onSubmit={(body) => savingsMut.mutate(body)}
                    loading={savingsMut.isPending}
                  />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const rows = passbookQuery.data?.transactions || [];
                    const csv =
                      'TransactionNumber,Date,Type,Method,Reference,Amount,BalanceAfter,ReceiptCode\n' +
                      rows
                        .map(
                          (r: any) =>
                            `"${r.transactionNumber}","${r.transactionDate.slice(0, 10)}","${r.transactionType}","${r.paymentMethod}","${r.transactionReference}",${r.amount},${r.balanceAfter},"${r.receipt?.verificationCode || ''}"`,
                        )
                        .join('\n');
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `passbook-${member.systemMemberCode}.csv`;
                    a.click();
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
              </div>
            }
          />

          {passbookQuery.isLoading ? (
            <LoadingState />
          ) : (
            <div className="space-y-4">
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <p className="text-[12px] font-medium text-ink-muted">Savings Account</p>
                    <p className="font-mono text-[15px] font-semibold text-ink-primary">
                      {passbookQuery.data?.account?.accountNumber}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] font-medium text-ink-muted">Current Balance</p>
                    <p className="font-mono text-[22px] font-semibold text-emerald-800 tabular-nums">
                      {formatCurrencyINR(passbookQuery.data?.account?.currentBalance)}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Tx Number</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Method / Reference</TableHead>
                      <TableHead align="right">Amount</TableHead>
                      <TableHead align="right">Balance After</TableHead>
                      <TableHead>Receipt Code</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(passbookQuery.data?.transactions || []).map((tx: any) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-mono text-[12px] text-ink-secondary">
                          {tx.transactionNumber}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {formatDateShort(tx.transactionDate)}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{tx.paymentMethod}</span>
                          <div className="font-mono text-[11px] text-ink-muted">
                            {tx.transactionReference}
                          </div>
                        </TableCell>
                        <TableMoneyCell
                          amount={tx.amount}
                          tone={Number(tx.amount) < 0 ? 'danger' : 'positive'}
                        />
                        <TableMoneyCell amount={tx.balanceAfter} />
                        <TableCell className="font-mono text-[12px] text-ink-secondary">
                          {tx.receipt ? (
                            <span className="inline-flex items-center gap-1">
                              <Receipt className="h-3.5 w-3.5 text-brand-700" />
                              {tx.receipt.verificationCode}
                            </span>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={tx.verificationStatus} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </div>
          )}
        </div>
      )}

      {/* LOANS & EMI */}
      {section === 'loans' && (
        <div className="space-y-6">
          <PageHeader
            title="Loans & EMI Repayment Schedule"
            description="Principal, interest, and fees are accounted separately. SakhiSetu records SHG & partner-lender schedules without independently sanctioning credit."
            actions={
              shgId &&
              memberId && (
                <LoanRequestModal
                  shgId={shgId}
                  memberId={memberId}
                  onSubmit={(body) => loanAppMut.mutate(body)}
                  loading={loanAppMut.isPending}
                />
              )
            }
          />

          {loansQuery.isLoading ? (
            <LoadingState />
          ) : (
            <div className="space-y-4">
              {(loansQuery.data || [])
                .filter((l) => l.memberId === memberId || hasPermission('loan:approve'))
                .slice(0, 8)
                .map((loan: any) => (
                  <Card key={loan.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <span className="font-mono text-[14px]">{loan.loanNumber}</span>
                            <StatusBadge status={loan.status} />
                          </CardTitle>
                          <CardDescription>
                            {loan.lenderName} ({loan.lenderCategory.replace(/_/g, ' ')}) •{' '}
                            {loan.loanApplication?.purpose}
                          </CardDescription>
                        </div>
                        <LoanScheduleModal loanId={loan.id} loanNumber={loan.loanNumber} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-3 rounded-lg border border-line bg-surface-subtle p-4 text-[13px] sm:grid-cols-4">
                        <div>
                          <span className="text-ink-muted">Sanctioned Principal</span>
                          <p className="mt-0.5 font-mono font-semibold text-ink-primary tabular-nums">
                            {formatCurrencyINR(loan.sanctionedPrincipal)}
                          </p>
                        </div>
                        <div>
                          <span className="text-ink-muted">Outstanding Principal</span>
                          <p className="mt-0.5 font-mono font-semibold text-amber-800 tabular-nums">
                            {formatCurrencyINR(loan.outstandingPrincipal)}
                          </p>
                        </div>
                        <div>
                          <span className="text-ink-muted">Outstanding Interest</span>
                          <p className="mt-0.5 font-mono font-semibold text-ink-primary tabular-nums">
                            {formatCurrencyINR(loan.outstandingInterest)}
                          </p>
                        </div>
                        <div>
                          <span className="text-ink-muted">Rate / Tenure</span>
                          <p className="mt-0.5 font-semibold text-ink-primary">
                            {loan.annualInterestRate}% p.a. • {loan.tenureMonths} mos
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

              <Card>
                <CardHeader>
                  <CardTitle>Submitted Loan Applications</CardTitle>
                </CardHeader>
                <CardContent>
                  {(loanAppsQuery.data || []).length === 0 ? (
                    <EmptyState
                      title="No applications"
                      description="Submit a loan request with group resolution reference."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {(loanAppsQuery.data || []).slice(0, 6).map((app: any) => (
                        <div
                          key={app.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3.5 text-[13px]"
                        >
                          <div>
                            <p className="font-semibold text-ink-primary">
                              {app.applicationNumber} • {app.purpose}
                            </p>
                            <p className="text-[12px] text-ink-muted">
                              {app.lenderName} • Resolution: {app.groupResolutionRef}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-semibold tabular-nums">
                              {formatCurrencyINR(app.requestedPrincipal)}
                            </p>
                            <StatusBadge status={app.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* PAYMENTS */}
      {section === 'payments' && (
        <div className="space-y-5">
          <PageHeader
            title="Payments & Reference History"
            description="User-entered UPI / Bank references remain Pending Confirmation until verified by provider reconciliation."
            actions={
              shgId &&
              memberId && (
                <RecordPaymentModal
                  shgId={shgId}
                  memberId={memberId}
                  onSubmit={(b) => paymentMut.mutate(b)}
                  loading={paymentMut.isPending}
                />
              )
            }
          />

          {paymentsQuery.isLoading ? (
            <LoadingState />
          ) : (
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Payment #</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Method / Reference</TableHead>
                    <TableHead align="right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Verification</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(paymentsQuery.data || []).map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-[12px] text-ink-secondary">
                        {p.paymentNumber}
                      </TableCell>
                      <TableCell>{p.purposeType}</TableCell>
                      <TableCell>
                        <span className="font-medium">{p.paymentMethod}</span>
                        <div className="font-mono text-[11px] text-ink-muted">
                          {p.paymentReference}
                        </div>
                      </TableCell>
                      <TableMoneyCell amount={p.amount} />
                      <TableCell>
                        <StatusBadge status={p.paymentStatus} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.verificationStatus} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </div>
      )}

      {/* MEETINGS */}
      {section === 'meetings' && (
        <div className="space-y-5">
          <PageHeader
            title="SHG Meetings, Attendance & Resolutions"
            description="Calendar, minutes, group resolutions, and member voting records."
          />
          {meetingsQuery.isLoading ? (
            <LoadingState />
          ) : (
            <div className="space-y-3">
              {(meetingsQuery.data || []).map((m: any) => (
                <Card key={m.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle>{m.title}</CardTitle>
                        <CardDescription>
                          <span className="font-mono">{m.meetingCode}</span> •{' '}
                          {formatDateShort(m.scheduledAt)} • {m.venue}
                        </CardDescription>
                      </div>
                      <StatusBadge status={m.status} />
                    </div>
                  </CardHeader>
                  <CardContent className="text-[13px] text-ink-secondary">
                    <p className="whitespace-pre-line">{m.agenda}</p>
                    <div className="mt-3 flex flex-wrap gap-4 font-mono text-[11px] text-ink-muted">
                      <span>Attendance: {m._count?.attendance ?? 0}</span>
                      <span>Resolutions: {m._count?.resolutions ?? 0}</span>
                      <span>Action items: {m._count?.actionItems ?? 0}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SCHEMES */}
      {section === 'schemes' && (
        <div className="space-y-5">
          <PageHeader
            title="Government Schemes (Demo Directory)"
            description="Browse indicative welfare & credit linkage schemes and submit consent-based tracking requests."
          />
          <Alert variant="warning">
            Scheme entries below are prototype catalogue references. Eligibility is not officially
            verified unless confirmed by an authorized government department.
          </Alert>
          {schemesQuery.isLoading ? (
            <LoadingState />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(schemesQuery.data || []).map((s: any) => (
                <Card key={s.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle>{lang === 'te' && s.nameTe ? s.nameTe : s.name}</CardTitle>
                        <CardDescription>
                          {s.department} • {s.code}
                        </CardDescription>
                      </div>
                      <StatusBadge status="DEMO" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-[13px]">
                    <p className="text-ink-secondary">{s.benefitSummary}</p>
                    <ul className="space-y-1 text-[12px] text-ink-muted">
                      {(s.eligibilityRules || []).map((r: any) => (
                        <li key={r.id}>
                          • {r.description} ({r.ruleValue})
                        </li>
                      ))}
                    </ul>
                    <Button
                      size="sm"
                      loading={schemeApplyMut.isPending}
                      onClick={() => schemeApplyMut.mutate(s.id)}
                    >
                      Apply with Consent
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BUSINESS */}
      {section === 'business' && (
        <div className="space-y-5">
          <PageHeader
            title="SHG Business & Marketplace"
            description="Livelihood enterprise catalogue, stock levels, and net P&L summary."
          />
          {businessesQuery.isLoading ? (
            <LoadingState />
          ) : (
            (businessesQuery.data || []).map((biz: any) => (
              <Card key={biz.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <ShoppingBag className="h-4 w-4 text-brand-700" />
                        {biz.businessName}
                      </CardTitle>
                      <CardDescription>
                        {biz.sector} • {biz.shg?.name}
                      </CardDescription>
                    </div>
                    <StatusBadge status={biz.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 rounded-lg border border-line bg-surface-subtle p-4 text-[13px] sm:grid-cols-3">
                    <div>
                      <span className="text-ink-muted">Total Revenue</span>
                      <p className="font-mono font-semibold text-emerald-800 tabular-nums">
                        {formatCurrencyINR(biz.pnlSummary?.revenue)}
                      </p>
                    </div>
                    <div>
                      <span className="text-ink-muted">Total Expenses</span>
                      <p className="font-mono font-semibold text-rose-700 tabular-nums">
                        {formatCurrencyINR(biz.pnlSummary?.expenses)}
                      </p>
                    </div>
                    <div>
                      <span className="text-ink-muted">Net Profit</span>
                      <p className="font-mono font-semibold text-ink-primary tabular-nums">
                        {formatCurrencyINR(biz.pnlSummary?.netProfit)}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(biz.products || []).map((prod: any) => (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between rounded-lg border border-line p-3.5 text-[13px]"
                      >
                        <div>
                          <p className="font-semibold text-ink-primary">{prod.name}</p>
                          <p className="font-mono text-[11px] text-ink-muted">
                            {prod.sku} • Stock: {prod.stockQuantity} {prod.unit}
                          </p>
                        </div>
                        <p className="font-mono font-semibold tabular-nums">
                          {formatCurrencyINR(prod.unitPrice)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TRAINING */}
      {section === 'training' && (
        <div className="space-y-5">
          <PageHeader
            title="Training & Certification"
            description="Skill modules, progress tracking, assessments, and certificates."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {(coursesQuery.data || []).map((c: any) => (
              <Card key={c.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-brand-700" />
                    {c.title}
                  </CardTitle>
                  <CardDescription>
                    {c.code} • {c.durationHours} hours • {c.category}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-[13px]">
                  <p className="text-ink-secondary">{c.description}</p>
                  <Button
                    size="sm"
                    onClick={() => enrollMut.mutate(c.id)}
                    loading={enrollMut.isPending}
                  >
                    Enroll in Course
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>My Enrollments &amp; Certificates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.trainingEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3.5 text-[13px]"
                >
                  <div>
                    <p className="font-semibold text-ink-primary">{enr.course.title}</p>
                    <p className="text-[12px] text-ink-muted">Progress: {enr.progressPercent}%</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {enr.certificate && (
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
                        Cert: {enr.certificate.certificateNumber}
                      </span>
                    )}
                    <StatusBadge status={enr.status} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* GRIEVANCES */}
      {section === 'grievances' && (
        <div className="space-y-5">
          <PageHeader
            title="Member Grievances & Support"
            description="Track ticket assignments, escalations, and resolution history."
            actions={
              <CreateGrievanceModal
                shgId={shgId}
                memberId={memberId}
                onSubmit={(b) => grievanceMut.mutate(b)}
                loading={grievanceMut.isPending}
              />
            }
          />
          <div className="space-y-3">
            {(grievancesQuery.data || []).map((g: any) => (
              <Card key={g.id}>
                <CardContent className="p-4 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-ink-primary">
                      {g.ticketNumber} • {g.subject}
                    </span>
                    <div className="flex gap-1.5">
                      <StatusBadge status={g.priority} />
                      <StatusBadge status={g.status} />
                    </div>
                  </div>
                  <p className="mt-1.5 text-ink-secondary">{g.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {section === 'notifications' && (
        <div className="space-y-5">
          <PageHeader
            title="Notifications & Reminders"
            description="EMI due reminders, savings schedules, meeting notices, and grievance updates."
          />
          <div className="space-y-2.5">
            {data.notifications.map((n) => (
              <Card key={n.id}>
                <CardContent className="p-4 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">
                      {lang === 'te' && n.titleTe ? n.titleTe : n.title}
                    </span>
                    <StatusBadge
                      status={n.isRead ? 'CLOSED' : 'PENDING'}
                      label={n.isRead ? 'Read' : 'Unread'}
                    />
                  </div>
                  <p className="mt-1 text-ink-secondary">{n.message}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* PROFILE */}
      {section === 'profile' && (
        <div className="space-y-5">
          <PageHeader
            title="Member Profile & DPDP Consent"
            description="Masked contact and bank details protected under privacy controls."
          />
          <div className="grid gap-4 sm:grid-cols-2 text-[13px]">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-4 w-4 text-brand-700" /> Identity &amp; Contact (Masked)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p>
                  System Code: <span className="font-mono font-semibold">{member.systemMemberCode}</span>
                </p>
                <p>Full Name: <strong>{member.fullName}</strong></p>
                <p>
                  Phone (Masked): <span className="font-mono">{member.phoneMasked}</span>
                </p>
                <div className="pt-1">
                  <StatusBadge status={member.verificationStatus} />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Masked Bank &amp; Consents</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(memberProfileQuery.data?.bankAccounts || []).map((b: any) => (
                  <p key={b.publicId}>
                    {b.bankName} ({b.ifscCode}):{' '}
                    <span className="font-mono font-semibold">{b.accountMasked}</span>
                  </p>
                ))}
                {(memberProfileQuery.data?.consents || []).map((c: any) => (
                  <p key={c.publicId} className="flex items-center gap-1.5 text-emerald-800">
                    <ShieldCheck className="h-4 w-4 shrink-0" /> {c.consentType} ({c.policyVersion})
                  </p>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function RecordSavingsModal({
  shgId,
  memberId,
  defaultAmount,
  onSubmit,
  loading,
}: {
  shgId: number;
  memberId: number;
  defaultAmount: string;
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(defaultAmount);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [ref, setRef] = useState(() => `SAV-MEM-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Add Savings
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Record Monthly Savings Deposit"
        description="Generates an immutable ledger transaction and verifiable receipt."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId,
              amount,
              paymentMethod,
              transactionReference: ref,
              collectionDate: new Date().toISOString().slice(0, 10),
              idempotencyKey: `IDEM-SAV-${crypto.randomUUID()}`,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>Amount (INR)</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div>
            <Label>Payment Method</Label>
            <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI Reference</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </Select>
          </div>
          <div>
            <Label required>Unique Reference Number</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Post to Savings Ledger
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LoanRequestModal({
  shgId,
  memberId,
  onSubmit,
  loading,
}: {
  shgId: number;
  memberId: number;
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [lenderCategory, setLenderCategory] = useState('STREE_NIDHI');
  const [lenderName, setLenderName] = useState('Stree Nidhi Credit Co-op (Demo Record)');
  const [purpose, setPurpose] = useState('');
  const [principal, setPrincipal] = useState('25000.00');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [resRef, setResRef] = useState(`RES-SHG-${Date.now().toString().slice(-4)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Apply for Loan
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Submit SHG / Partner Loan Request"
        description="Requires SHG group resolution reference and authorized loan officer review."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId,
              lenderCategory,
              lenderName,
              purpose,
              requestedPrincipal: principal,
              annualInterestRate: '12.00',
              tenureMonths: Number(tenureMonths),
              groupResolutionRef: resRef,
              resolutionDate: new Date().toISOString().slice(0, 10),
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label>Lender Category</Label>
            <Select value={lenderCategory} onChange={(e) => setLenderCategory(e.target.value)}>
              <option value="INTERNAL_SHG">Internal SHG Corpus</option>
              <option value="BANK_LINKED">Bank Linkage</option>
              <option value="STREE_NIDHI">Stree Nidhi Record</option>
            </Select>
          </div>
          <div>
            <Label required>Lender Name</Label>
            <Input value={lenderName} onChange={(e) => setLenderName(e.target.value)} required />
          </div>
          <div>
            <Label required>Livelihood Purpose</Label>
            <Input
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Tailoring machine"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Requested Principal (INR)</Label>
              <Input value={principal} onChange={(e) => setPrincipal(e.target.value)} required />
            </div>
            <div>
              <Label required>Tenure (Months)</Label>
              <Input
                type="number"
                value={tenureMonths}
                onChange={(e) => setTenureMonths(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <Label required>SHG Group Resolution Ref</Label>
            <Input value={resRef} onChange={(e) => setResRef(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Submit Application
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LoanScheduleModal({ loanId, loanNumber }: { loanId: number; loanNumber: string }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['loan-schedule', loanId],
    queryFn: () => apiFetch<any>(`/loans/${loanId}/schedule`),
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          View Details
        </Button>
      </DialogTrigger>
      <DialogContent title={`EMI Schedule — ${loanNumber}`} className="max-w-2xl">
        {isLoading ? (
          <LoadingState />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>#</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead align="right">Principal</TableHead>
                  <TableHead align="right">Interest</TableHead>
                  <TableHead align="right">Total Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.schedule?.installments || []).map((inst: any) => (
                  <TableRow key={inst.id}>
                    <TableCell className="font-mono text-[12px]">{inst.installmentNumber}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateShort(inst.dueDate)}</TableCell>
                    <TableMoneyCell amount={inst.principalDue} />
                    <TableMoneyCell amount={inst.interestDue} />
                    <TableMoneyCell amount={inst.totalDue} />
                    <TableCell>
                      <StatusBadge status={inst.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecordPaymentModal({
  shgId,
  memberId,
  onSubmit,
  loading,
}: {
  shgId: number;
  memberId: number;
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('500.00');
  const [method, setMethod] = useState('UPI');
  const [ref, setRef] = useState(() => `UPI-REF-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Record Payment
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Record Payment Reference"
        description="UPI and Bank transfers remain Pending Confirmation until verified via provider callback or reconciliation."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId,
              purposeType: 'SAVINGS',
              amount,
              paymentMethod: method,
              paymentReference: ref,
              providerName: 'SANDBOX_UPI',
              idempotencyKey: `IDEM-PAY-${crypto.randomUUID()}`,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>Amount (INR)</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div>
            <Label>Method</Label>
            <Select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CASH">Cash</option>
            </Select>
          </div>
          <div>
            <Label required>Reference / RRN / UTR</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Submit Payment Record
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CreateGrievanceModal({
  shgId,
  memberId,
  onSubmit,
  loading,
}: {
  shgId?: number;
  memberId?: number;
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('SAVINGS_DISCREPANCY');
  const [priority, setPriority] = useState('MEDIUM');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Raise Ticket
        </Button>
      </DialogTrigger>
      <DialogContent title="Submit Grievance Ticket">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ shgId, memberId, category, priority, subject, description });
            setOpen(false);
            setSubject('');
            setDescription('');
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="SAVINGS_DISCREPANCY">Savings Discrepancy</option>
                <option value="LOAN_DELAY">Loan Delay</option>
                <option value="EMI_DISPUTE">EMI Dispute</option>
                <option value="SCHEME_ELIGIBILITY">Scheme Eligibility</option>
                <option value="MEETING_GOVERNANCE">Meeting Governance</option>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </Select>
            </div>
          </div>
          <div>
            <Label required>Subject</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div>
            <Label required>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Submit Grievance
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
