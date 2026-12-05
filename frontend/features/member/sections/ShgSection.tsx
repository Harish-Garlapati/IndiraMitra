'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Calendar,
  ChevronRight,
  Landmark,
  MapPin,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useI18n, useOnlineStatus, useShgDetail } from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/form-controls';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/data-table';
import type { MemberDashboardPayload } from '@/services';
import { ShgBannerIllustration } from '../components/SakhiIllustrations';

type ShgTab = 'OVERVIEW' | 'DIRECTORY';

export function ShgSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const { shg } = data;
  const shgDetailQuery = useShgDetail(shg?.id, Boolean(shg?.id));
  const [tab, setTab] = useState<ShgTab>('OVERVIEW');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'LEADERS'>('ALL');

  const detail = shgDetailQuery.data;
  const leadership = detail?.leadership || shg?.leadership || [];
  const memberships = useMemo(() => detail?.memberships || [], [detail?.memberships]);

  const filteredMembers = useMemo(() => {
    let list = memberships;
    if (roleFilter === 'LEADERS') {
      list = list.filter((ms) => ms.roleInGroup !== 'MEMBER');
    }
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (ms) =>
        ms.member.fullName.toLowerCase().includes(q) ||
        ms.member.systemMemberCode.toLowerCase().includes(q) ||
        ms.roleInGroup.toLowerCase().includes(q),
    );
  }, [memberships, search, roleFilter]);

  if (!shg) {
    return (
      <EmptyState
        title="No SHG affiliation assigned"
        description="Contact your district or mandal coordinator for SHG group linking."
      />
    );
  }

  const shgName = lang === 'te' && shg.nameTe ? shg.nameTe : shg.name;

  return (
    <div className="space-y-4">
      {/* Group Banner Identity Card matching 16-my-shg.png (Boards 1, 2, 3) */}
      <Card className="overflow-hidden rounded-2xl border-line shadow-card">
        <div className="border-b border-line bg-brand-50/40 p-2.5 pb-0">
          <ShgBannerIllustration className="h-[104px] rounded-t-xl" />
        </div>

        <CardContent className="space-y-3 p-4 text-center sm:p-5">
          <div>
            <h1 className="font-display text-[20px] font-extrabold leading-tight tracking-tight text-ink-primary sm:text-[23px]">
              {shgName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary">
                {shg.groupCode}
              </span>
              <StatusBadge status={shg.verificationStatus} />
              <StatusBadge status={shg.classification} />
            </div>
            <p className="mt-2 inline-flex items-center justify-center gap-1 text-[12.5px] font-medium text-ink-secondary">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
              <span>
                {shg.village?.name || shg.ulb?.name || '—'}, {shg.mandal?.name || '—'},{' '}
                {shg.district?.name || '—'}
              </span>
            </p>
          </div>

          {/* 3-Column Visual Stat Strip matching 16-my-shg.png */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl border border-line bg-surface-subtle p-2.5">
              <Users className="mx-auto h-4 w-4 text-brand-700" aria-hidden="true" />
              <p className="mt-1 font-display text-[17px] font-extrabold text-ink-primary tabular-nums">
                {detail?.memberships ? detail.memberships.length : '—'}
              </p>
              <p className="text-[11px] font-semibold text-ink-muted">
                {lang === 'te' ? 'సభ్యులు' : 'Members'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-2.5">
              <UserCheck className="mx-auto h-4 w-4 text-saffron-600" aria-hidden="true" />
              <p className="mt-1 font-display text-[17px] font-extrabold text-ink-primary tabular-nums">
                {leadership.length}
              </p>
              <p className="text-[11px] font-semibold text-ink-muted">
                {lang === 'te' ? 'బాధ్యులు' : 'Bearers'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-2.5">
              <Landmark className="mx-auto h-4 w-4 text-brand-700" aria-hidden="true" />
              <p className="mt-1 font-display text-[16px] font-extrabold text-brand-700 tabular-nums">
                {formatCurrencyINR(shg.monthlySavingsTarget)}
              </p>
              <p className="text-[11px] font-semibold text-ink-muted">
                {lang === 'te' ? 'నెల లక్ష్యం' : 'Monthly'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overview | Member Directory Segmented Pill Tabs (16 vs 17) */}
      <div
        role="tablist"
        aria-label="My SHG sections"
        className="grid grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-2xs sm:max-w-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'OVERVIEW'}
          onClick={() => setTab('OVERVIEW')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'OVERVIEW'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te' ? 'సంఘ వివరాలు' : 'Group Overview'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'DIRECTORY'}
          onClick={() => setTab('DIRECTORY')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'DIRECTORY'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {t('member.groupMembers', 'Group Members')} ({memberships.length})
        </button>
      </div>

      {tab === 'OVERVIEW' ? (
        <div className="space-y-4">
          {/* Quick Navigation Menu List matching 16-my-shg.png */}
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <button
              type="button"
              onClick={() => setTab('DIRECTORY')}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-display text-[14.5px] font-bold text-ink-primary">
                    {t('member.groupMembers', 'Group Members')} ({memberships.length})
                  </span>
                  <span className="block text-[12px] text-ink-muted">
                    {lang === 'te'
                      ? 'సభ్యుల జాబితా & హోదా చూడండి'
                      : 'Browse member directory & roles'}
                  </span>
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            </button>

            <Link
              href="/member/meetings"
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-600">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-display text-[14.5px] font-bold text-ink-primary">
                    {t('member.meetingHistory', 'Meeting History & Schedule')}
                  </span>
                  <span className="block text-[12px] text-ink-muted">
                    {lang === 'te'
                      ? 'హాజరు, తీర్మానాలు & తదుపరి సమావేశం చూడండి'
                      : 'Attendance, minutes & group resolutions'}
                  </span>
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            </Link>
          </div>

          {/* Group Governance Details */}
          <Card className="rounded-2xl shadow-card">
            <CardContent className="divide-y divide-line p-0 text-[13px]">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex items-center gap-2 text-ink-muted">
                  <Building2 className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  {lang === 'te' ? 'సంఘం కోడ్' : 'SHG Code'}
                </span>
                <span className="font-mono font-semibold text-ink-primary">{shg.groupCode}</span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex items-center gap-2 text-ink-muted">
                  <Landmark className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  {t('member.monthlyTarget')}
                </span>
                <span className="font-display text-[14.5px] font-extrabold text-brand-700 tabular-nums">
                  {formatCurrencyINR(shg.monthlySavingsTarget)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex items-center gap-2 text-ink-muted">
                  <Calendar className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  {lang === 'te' ? 'స్థాపన తేదీ' : 'Formation Date'}
                </span>
                <span className="font-medium text-ink-primary">
                  {formatDateShort(shg.formationDate)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* SHG Office Bearers */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-0.5">
              <ShieldCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
              <h2 className="font-display text-[15.5px] font-bold text-ink-primary">
                {t('member.officeBearers', 'SHG Office Bearers')}
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {leadership.map((l, idx) => (
                <Card key={`${l.designation}-${idx}`} className="rounded-2xl shadow-card">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-700 font-display text-[14px] font-extrabold text-white">
                      {l.member.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-brand-700">
                        {l.designation}
                      </span>
                      <p className="mt-1 truncate font-display text-[14px] font-bold text-ink-primary">
                        {l.member.fullName}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {l.member.systemMemberCode}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* SCREEN 17: MEMBER DIRECTORY */
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2" role="group" aria-label="Member role filter">
              {(
                [
                  { id: 'ALL', label: lang === 'te' ? `అన్నీ (${memberships.length})` : `All (${memberships.length})` },
                  { id: 'LEADERS', label: lang === 'te' ? 'బాధ్యులు' : 'Office Bearers' },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setRoleFilter(pill.id)}
                  className={cn(
                    'min-h-[44px] rounded-full border px-4 text-[12.5px] font-semibold transition-colors',
                    roleFilter === pill.id
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle',
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={lang === 'te' ? 'సభ్యులను వెతకండి...' : 'Search member name or code...'}
              className="w-full sm:w-64"
            />
          </div>

          {shgDetailQuery.isLoading ? (
            <LoadingState />
          ) : shgDetailQuery.isError ? (
            <ErrorState
              isOffline={!online}
              message={(shgDetailQuery.error as Error)?.message || 'Failed to load SHG members'}
              onRetry={() => void shgDetailQuery.refetch()}
            />
          ) : filteredMembers.length === 0 ? (
            <EmptyState
              title="No members match search"
              description="Try clearing the search box to see all group members."
            />
          ) : (
            <>
              {/* Mobile Member Cards (17-member-directory.png) */}
              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card md:hidden">
                {filteredMembers.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex min-h-[66px] items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 font-display text-[14px] font-extrabold text-brand-800">
                        {ms.member.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14.5px] font-bold text-ink-primary">
                          {ms.member.fullName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-ink-muted">
                          {ms.member.systemMemberCode} • {ms.roleInGroup}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={ms.member.verificationStatus} />
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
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
                      {filteredMembers.map((ms) => (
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
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
