'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  Banknote,
  Building2,
  Calendar,
  FileCheck,
  Landmark,
  MessageSquareWarning,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/ui/badge';
import { Select } from '@/components/ui/form-controls';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';

function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-line bg-surface p-3 text-[12px] shadow-elevated">
      <p className="mb-1.5 font-semibold text-ink-primary">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-ink-primary tabular-nums">
              {formatCurrencyINR(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [districtId, setDistrictId] = useState('');
  const [mandalId, setMandalId] = useState('');

  const geoQuery = useQuery({
    queryKey: ['geo-districts'],
    queryFn: () => apiFetch<any[]>('/geography/districts'),
  });

  const mandalsQuery = useQuery({
    queryKey: ['geo-mandals', districtId],
    queryFn: () => apiFetch<any[]>(`/geography/mandals?districtId=${districtId}`),
    enabled: Boolean(districtId),
  });

  const summaryQuery = useQuery({
    queryKey: ['admin-summary', districtId, mandalId, user?.username],
    queryFn: () => {
      const params = new URLSearchParams();
      if (districtId) params.set('districtId', districtId);
      if (mandalId) params.set('mandalId', mandalId);
      const q = params.toString();
      return apiFetch<any>(`/reports/summary${q ? `?${q}` : ''}`);
    },
  });

  if (summaryQuery.isLoading) return <LoadingState />;
  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <ErrorState
        message={(summaryQuery.error as Error)?.message || 'Failed to load dashboard summary'}
        onRetry={() => summaryQuery.refetch()}
      />
    );
  }

  const { kpis, monthlyTrends, districtPerformance, loanPortfolioByCategory, recentMeetings } =
    summaryQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrative Command Centre"
        description={`Live database telemetry scoped to your ${user?.scopes?.[0]?.scopeLevel || 'STATE'} assignment.`}
        badge={<StatusBadge status="DEMO" label="Live Database Figures (Demo Dataset)" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-44"
              value={districtId}
              onChange={(e) => {
                setDistrictId(e.target.value);
                setMandalId('');
              }}
              aria-label="Filter by District"
            >
              <option value="">All Authorized Districts</option>
              {(geoQuery.data || []).map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>

            <Select
              className="w-40"
              value={mandalId}
              onChange={(e) => setMandalId(e.target.value)}
              disabled={!districtId}
              aria-label="Filter by Mandal"
            >
              <option value="">All Mandals</option>
              {(mandalsQuery.data || []).map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>

            {(districtId || mandalId) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDistrictId('');
                  setMandalId('');
                }}
              >
                Reset
              </Button>
            )}
          </div>
        }
      />

      {/* Financial & Operational KPIs */}
      <section aria-label="Key Performance Metrics" className="space-y-3">
        <h2 className="section-title">Portfolio &amp; Operations Overview</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total SHGs (Active)"
            value={`${kpis.totalShgs} (${kpis.activeShgs})`}
            subtitle={`${kpis.pendingShgVerifications} pending verification`}
            icon={Building2}
            tone="emerald"
          />
          <StatCard
            title="Total SHG Members"
            value={kpis.totalMembers}
            subtitle={`${kpis.pendingMemberVerifications} pending verification`}
            icon={Users}
            tone="navy"
          />
          <StatCard
            title="Total Corpus Savings"
            value={formatCurrencyINR(kpis.totalSavings)}
            subtitle="Verified ledger balance"
            icon={Banknote}
            tone="emerald"
          />
          <StatCard
            title="Loan Portfolio (Outstanding)"
            value={formatCurrencyINR(kpis.outstandingLoans)}
            subtitle={`Disbursed: ${formatCurrencyINR(kpis.totalLoanPortfolio)}`}
            icon={Landmark}
            tone="sky"
          />

          <StatCard
            title="Monthly Collections Received"
            value={formatCurrencyINR(kpis.collectionsReceived)}
            subtitle={`Target: ${formatCurrencyINR(kpis.monthlyCollectionTarget)}`}
            icon={TrendingUp}
            tone="emerald"
          />
          <StatCard
            title="Pending Monthly Collections"
            value={formatCurrencyINR(kpis.pendingCollections)}
            subtitle="Current cycle balance"
            icon={Activity}
            tone="amber"
          />
          <StatCard
            title="Overdue EMI Installments"
            value={`${kpis.overdueRepaymentsCount} EMIs`}
            subtitle={`Overdue: ${formatCurrencyINR(kpis.overdueAmount)}`}
            icon={AlertTriangle}
            tone={kpis.overdueRepaymentsCount > 0 ? 'rose' : 'emerald'}
          />
          <StatCard
            title="Principal / Interest Split"
            value={formatCurrencyINR(kpis.outstandingPrincipal)}
            subtitle={`Interest Out: ${formatCurrencyINR(kpis.outstandingInterest)}`}
            icon={Landmark}
            tone="navy"
          />

          <StatCard
            title="Schemes & Benefits Tracked"
            value={`${kpis.schemeApplications} Apps`}
            subtitle={`Tracked: ${formatCurrencyINR(kpis.benefitsTracked)}`}
            icon={FileCheck}
            tone="sky"
          />
          <StatCard
            title="Active Field Officers"
            value={kpis.activeFieldOfficers}
            subtitle="Village & SHG field roster"
            icon={UserCheck}
            tone="navy"
          />
          <StatCard
            title="Pending Grievances"
            value={kpis.grievancesPending}
            subtitle="Open / In Progress / Escalated"
            icon={MessageSquareWarning}
            tone={kpis.grievancesPending > 0 ? 'amber' : 'emerald'}
          />
          <StatCard
            title="Sync & Recon Exceptions"
            value={kpis.dataSyncExceptions}
            subtitle="Conflicts & unmatched items"
            icon={ShieldAlert}
            tone={kpis.dataSyncExceptions > 0 ? 'rose' : 'emerald'}
          />
        </div>
      </section>

      {/* Analytics Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Savings Target vs Collection</CardTitle>
            <CardDescription>Aggregated from verified SHG savings schedules</CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475467' }} axisLine={{ stroke: '#e4e7ec' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CurrencyTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="target" name="Target (₹)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name="Collected (₹)" fill="#065f46" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>District Performance (Savings vs Loan Principal)</CardTitle>
            <CardDescription>Cross-district corpus vs active credit exposure</CardDescription>
          </CardHeader>
          <CardContent className="h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtPerformance} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f0" vertical={false} />
                <XAxis dataKey="districtName" tick={{ fontSize: 11, fill: '#475467' }} axisLine={{ stroke: '#e4e7ec' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CurrencyTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="totalSavings" name="Savings Corpus (₹)" fill="#0f766e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="loanOutstanding" name="Loan Principal Out (₹)" fill="#101828" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Mix & Recent Meetings */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Loan Portfolio by Lender Category</CardTitle>
            <CardDescription>Internal SHG, Bank Linkage, and Stree Nidhi records</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(loanPortfolioByCategory || []).map((c: any) => (
              <div
                key={c.category}
                className="flex items-center justify-between rounded-lg border border-line bg-surface-subtle px-3.5 py-3 text-[13px]"
              >
                <div>
                  <p className="font-semibold text-ink-primary">{c.category.replace(/_/g, ' ')}</p>
                  <p className="text-[12px] text-ink-muted">{c.count} loan accounts</p>
                </div>
                <p className="font-mono font-semibold text-ink-primary tabular-nums">
                  {formatCurrencyINR(c.outstanding)}
                </p>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/admin/loans">
                <Button size="sm" variant="outline">Manage Loans</Button>
              </Link>
              <Link href="/admin/payments">
                <Button size="sm" variant="outline">Reconciliation Queue</Button>
              </Link>
              <Link href="/admin/approvals">
                <Button size="sm">Maker-Checker Queue</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-brand-700" aria-hidden="true" />
              Recent SHG Meetings &amp; Activity
            </CardTitle>
            <CardDescription>Latest scheduled and completed group meetings within scope</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(recentMeetings || []).map((m: any) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-line px-3.5 py-2.5 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-primary">{m.title}</p>
                  <p className="truncate text-[12px] text-ink-muted">
                    {m.shg?.name} • {formatDateShort(m.scheduledAt)}
                  </p>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
