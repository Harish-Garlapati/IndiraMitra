'use client';

import React from 'react';
import Link from 'next/link';
import { Banknote, Calendar, CreditCard, Landmark } from 'lucide-react';
import { useI18n } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';

export function HomeSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const { member, shg, summary } = data;

  return (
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
              <Button size="sm" variant="outline">
                View Passbook
              </Button>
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
                  <p className="font-mono text-[11px] text-ink-muted">{sa.applicationNumber}</p>
                </div>
                <StatusBadge status={sa.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
