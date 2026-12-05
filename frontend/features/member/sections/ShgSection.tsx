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
  Users,
} from 'lucide-react';
import { useI18n, useShgDetail } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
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
import { ShgCommunityEmblem } from '../components/SakhiIllustrations';

export function ShgSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const { shg } = data;
  const shgDetailQuery = useShgDetail(shg?.id, Boolean(shg?.id));
  const [search, setSearch] = useState('');

  const detail = shgDetailQuery.data;
  const leadership = detail?.leadership || shg?.leadership || [];
  const memberships = useMemo(() => detail?.memberships || [], [detail?.memberships]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return memberships;
    return memberships.filter(
      (ms) =>
        ms.member.fullName.toLowerCase().includes(q) ||
        ms.member.systemMemberCode.toLowerCase().includes(q) ||
        ms.roleInGroup.toLowerCase().includes(q),
    );
  }, [memberships, search]);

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
    <div className="space-y-5">
      {/* Group Profile Card (Board 1 Screen D + Board 2 Details) */}
      <Card className="overflow-hidden rounded-2xl border-line shadow-card">
        <div className="bg-gradient-to-br from-[#075B46] via-[#0A7358] to-[#10A981] p-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="rounded-2xl bg-white p-1.5 shadow-card">
                <ShgCommunityEmblem className="h-14 w-14" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-100">
                  {t('member.myShg', 'My SHG Group')}
                </p>
                <h1 className="mt-0.5 font-display text-[19px] font-extrabold leading-snug tracking-tight sm:text-[23px]">
                  {shgName}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StatusBadge status={shg.verificationStatus} />
                  <StatusBadge status={shg.classification} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <CardContent className="divide-y divide-line p-0 text-[13px]">
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="flex items-center gap-2 text-ink-muted">
              <Building2 className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {lang === 'te' ? 'సంఘం కోడ్' : 'SHG Code'}
            </span>
            <span className="font-mono font-semibold text-ink-primary">{shg.groupCode}</span>
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="flex items-center gap-2 text-ink-muted">
              <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {t('member.groupMembers', 'Group Members')}
            </span>
            <span className="font-mono font-semibold text-ink-primary">
              {detail?.memberships ? detail.memberships.length : '—'}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3 px-5 py-3">
            <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-ink-muted">
              <MapPin className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {lang === 'te' ? 'గ్రామం / మండలం' : 'Location'}
            </span>
            <span className="text-right font-medium leading-snug text-ink-primary">
              {shg.village?.name || shg.ulb?.name || '—'}, {shg.mandal?.name || '—'},{' '}
              {shg.district?.name || '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="flex items-center gap-2 text-ink-muted">
              <Landmark className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {t('member.monthlyTarget')}
            </span>
            <span className="font-display text-[15px] font-extrabold text-brand-700 tabular-nums">
              {formatCurrencyINR(shg.monthlySavingsTarget)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-3">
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

      {/* Quick Action Link to Meeting History (Board 1 Screen D) */}
      <Link
        href="/member/meetings"
        className="flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-brand-200/80 bg-surface px-4 py-3 shadow-xs transition-colors hover:border-brand-400"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-ink-primary">
              {t('member.meetingHistory', 'Meeting History & Schedule')}
            </p>
            <p className="text-[12px] text-ink-muted">
              {lang === 'te'
                ? 'హాజరు, తీర్మానాలు & తదుపరి సమావేశం చూడండి'
                : 'View attendance, minutes, resolutions & upcoming meetings'}
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-ink-muted" aria-hidden="true" />
      </Link>

      {/* SHG Office Bearers */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
          <h2 className="text-[15px] font-bold text-ink-primary">
            {t('member.officeBearers', 'SHG Office Bearers')}
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {leadership.map((l, idx) => (
            <Card key={`${l.designation}-${idx}`} className="rounded-2xl shadow-xs">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[13px] font-bold text-brand-800">
                  {l.member.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-brand-700">
                    {l.designation}
                  </span>
                  <p className="mt-1 truncate text-[14px] font-bold text-ink-primary">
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

      {/* Group Member Roster */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <h2 className="text-[15px] font-bold text-ink-primary">
              {t('member.groupMembers', 'Group Members')} ({memberships.length})
            </h2>
          </div>
          {memberships.length > 4 && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={lang === 'te' ? 'సభ్యులను వెతకండి...' : 'Search member name or code...'}
              className="w-full sm:w-64"
            />
          )}
        </div>

        {shgDetailQuery.isLoading ? (
          <LoadingState />
        ) : shgDetailQuery.isError ? (
          <ErrorState
            message={(shgDetailQuery.error as Error)?.message || 'Failed to load SHG members'}
            onRetry={() => shgDetailQuery.refetch()}
          />
        ) : filteredMembers.length === 0 ? (
          <EmptyState
            title="No members match search"
            description="Try clearing the search box to see all group members."
          />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-2 md:hidden">
              {filteredMembers.map((ms) => (
                <div
                  key={ms.id}
                  className="flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-[13px] font-bold text-brand-800">
                      {ms.member.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink-primary">
                        {ms.member.fullName}
                      </p>
                      <p className="font-mono text-[11.5px] text-ink-muted">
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
    </div>
  );
}
