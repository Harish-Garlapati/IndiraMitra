'use client';

import React from 'react';
import { Building2, Calendar, MapPin, ShieldCheck, Users } from 'lucide-react';
import { useI18n, useShgDetail } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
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

export function ShgSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const { shg } = data;
  const shgDetailQuery = useShgDetail(shg?.id);

  const shgDisplayName = lang === 'te' && shg?.nameTe ? shg.nameTe : shg?.name || t('member.myShg');
  const nextMeeting = data.upcomingMeetings[0] || null;
  const memberships = shgDetailQuery.data?.memberships || [];

  return (
    <div className="space-y-5">
      {/* Group Hero Card */}
      <Card className="overflow-hidden rounded-2xl border-emerald-800/15 bg-gradient-to-br from-brand-800 to-brand-700 text-white shadow-card">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-emerald-100/90">
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono text-[12px]">{shg?.groupCode || '—'}</span>
              </div>
              <h1 className="mt-1 text-[20px] font-bold tracking-tight sm:text-[22px]">
                {shgDisplayName}
              </h1>
              {shg && (
                <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-emerald-100/85">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {shg.village?.name || shg.ulb?.name || '—'}, {shg.mandal?.name || '—'},{' '}
                    {shg.district?.name || '—'}
                  </span>
                </p>
              )}
            </div>
            {shg && <StatusBadge status={shg.verificationStatus} />}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/10 p-3.5 text-[12.5px]">
            <div>
              <p className="text-emerald-100/80">{t('member.monthlyTarget')}</p>
              <p className="mt-0.5 font-mono text-[15px] font-bold tabular-nums">
                {formatCurrencyINR(shg?.monthlySavingsTarget || '0.00')}
              </p>
            </div>
            <div>
              <p className="text-emerald-100/80">{t('member.meetingSchedule')}</p>
              <p className="mt-0.5 flex items-center gap-1 font-medium">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{nextMeeting ? formatDateShort(nextMeeting.scheduledAt) : 'Monthly'}</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Office Bearers */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold text-ink-primary">
          {lang === 'te' ? 'సంఘ నాయకులు' : 'SHG Office Bearers'}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(shg?.leadership || []).map((l, idx) => (
            <Card key={idx} className="rounded-2xl shadow-xs">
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

      {/* Member Roster */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-primary">
            <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>
              {lang === 'te' ? 'సభ్యుల జాబితా (గోప్యత రక్షిత)' : 'Member Roster (Privacy-Protected)'}
            </span>
          </h2>
          <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
            {memberships.length}
          </span>
        </div>

        {shgDetailQuery.isLoading ? (
          <LoadingState />
        ) : shgDetailQuery.isError ? (
          <ErrorState
            message={(shgDetailQuery.error as Error)?.message || 'Failed to load SHG roster'}
            onRetry={() => shgDetailQuery.refetch()}
          />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-2 md:hidden">
              {memberships.map((ms) => (
                <div
                  key={ms.id}
                  className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink-primary">
                      {ms.member.fullName}
                    </p>
                    <p className="font-mono text-[11.5px] text-ink-muted">
                      {ms.member.systemMemberCode} • {ms.roleInGroup}
                    </p>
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
                    {memberships.map((ms) => (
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
