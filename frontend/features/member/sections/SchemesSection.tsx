'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Info, ShieldCheck, Sprout, Store } from 'lucide-react';
import {
  useApplyScheme,
  useI18n,
  useOnlineStatus,
  useSchemeApplications,
  useSchemes,
} from '@/hooks';
import { cn, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { SearchInput } from '@/components/ui/form-controls';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload, SchemeItem } from '@/services';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type SchemeTab = 'DIRECTORY' | 'APPLICATIONS';

export function SchemesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const schemesQuery = useSchemes();
  const appsQuery = useSchemeApplications();
  const schemeApplyMut = useApplyScheme();

  const [tab, setTab] = useState<SchemeTab>('DIRECTORY');
  const [search, setSearch] = useState('');
  const [selectedScheme, setSelectedScheme] = useState<SchemeItem | null>(null);

  const schemes = useMemo(() => schemesQuery.data || [], [schemesQuery.data]);
  const myApplications = useMemo(() => {
    const list = appsQuery.data || data.schemeApplications || [];
    return list.filter((a) => !a.member || a.member.id === member.id);
  }, [appsQuery.data, data.schemeApplications, member.id]);

  const appliedSchemeCodes = useMemo(
    () => new Set(myApplications.map((a) => a.scheme.code)),
    [myApplications],
  );

  const filteredSchemes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return schemes;
    return schemes.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.nameTe || '').toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q),
    );
  }, [schemes, search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {lang === 'te' ? 'ప్రభుత్వ పథకాలు (డెమో)' : 'Government Schemes (Demo Directory)'}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'సంక్షేమ పథకాల వివరాలు, అర్హత నియమాలు మరియు అనుమతి ఆధారిత దరఖాస్తులు.'
            : 'Browse indicative welfare & credit linkage schemes and submit consent-based tracking requests.'}
        </p>
      </div>

      {/* Prototype Note */}
      <Alert variant="warning">
        {lang === 'te'
          ? 'ఇవి నమూనా పథకం వివరాలు మాత్రమే. అధికారిక శాఖ ఆమోదం తర్వాత మాత్రమే అర్హత నిర్ధారించబడుతుంది.'
          : 'Scheme entries below are prototype catalogue references. Official eligibility is confirmed by the relevant department.'}
      </Alert>

      {/* Segmented Directory | Applications Tabs */}
      <div
        role="tablist"
        aria-label="Schemes view switch"
        className="grid grid-cols-2 rounded-full border border-brand-200 bg-brand-50/70 p-1 sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'DIRECTORY'}
          onClick={() => setTab('DIRECTORY')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'DIRECTORY' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te' ? `పథకాలు (${schemes.length})` : `Directory (${schemes.length})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'APPLICATIONS'}
          onClick={() => setTab('APPLICATIONS')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'APPLICATIONS' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te'
            ? `నా దరఖాస్తులు (${myApplications.length})`
            : `My Applied (${myApplications.length})`}
        </button>
      </div>

      {tab === 'DIRECTORY' ? (
        <>
          {schemes.length > 2 && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={lang === 'te' ? 'పథకం పేరు లేదా శాఖ వెతకండి...' : 'Search schemes...'}
            />
          )}

          {schemesQuery.isLoading ? (
            <LoadingState />
          ) : schemesQuery.isError ? (
            <ErrorState
              isOffline={!online}
              message={(schemesQuery.error as Error)?.message || 'Failed to load schemes catalogue'}
              onRetry={() => void schemesQuery.refetch()}
            />
          ) : filteredSchemes.length === 0 ? (
            <EmptyState
              title="No schemes listed"
              description="No welfare schemes match your current filter."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredSchemes.map((s, idx) => {
                const alreadyApplied = appliedSchemeCodes.has(s.code);
                const SchemeIcon = idx % 3 === 0 ? Sprout : idx % 3 === 1 ? Store : FileText;
                const badgeTone =
                  idx % 3 === 0
                    ? 'bg-brand-50 text-brand-700 border-brand-200/70'
                    : idx % 3 === 1
                      ? 'bg-saffron-50 text-saffron-600 border-saffron-200/70'
                      : 'bg-[#eef5fc] text-[#1e5b70] border-[#d3e4f4]';
                return (
                  <Card key={s.id} className="rounded-2xl shadow-card">
                    <CardHeader className="pb-2">
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border',
                            badgeTone,
                          )}
                        >
                          <SchemeIcon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <CardTitle className="font-display text-[15.5px] font-bold leading-snug text-ink-primary">
                              {lang === 'te' && s.nameTe ? s.nameTe : s.name}
                            </CardTitle>
                            <StatusBadge status="DEMO" />
                          </div>
                          <CardDescription className="mt-0.5 truncate">
                            {s.department} • {s.code}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-[13px]">
                      <p className="leading-relaxed text-ink-secondary">{s.benefitSummary}</p>

                      {(s.eligibilityRules || []).length > 0 && (
                        <div className="rounded-xl border border-line bg-surface-subtle p-3">
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                            {lang === 'te' ? 'సూచిక అర్హత నియమాలు' : 'Indicative Rules'}
                          </p>
                          <ul className="space-y-1 text-[12px] text-ink-secondary">
                            {(s.eligibilityRules || []).map((r) => (
                              <li key={r.id} className="flex items-start gap-1.5">
                                <CheckCircle2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700"
                                  aria-hidden="true"
                                />
                                <span>
                                  {r.description} ({r.ruleValue})
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          variant="outline"
                          className="min-h-[44px] flex-1 rounded-full"
                          onClick={() => setSelectedScheme(s)}
                        >
                          <Info className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'te' ? 'వివరాలు' : 'View Details'}
                        </Button>

                        <Button
                          className="min-h-[44px] flex-1 rounded-full bg-saffron-500 font-bold text-white hover:bg-saffron-600 disabled:border disabled:border-brand-200 disabled:bg-brand-50 disabled:text-brand-800 disabled:opacity-100"
                          loading={schemeApplyMut.isPending}
                          disabled={!online || !shg?.id || !member.id || alreadyApplied}
                          onClick={() =>
                            shg?.id &&
                            schemeApplyMut.mutate({
                              schemeId: s.id,
                              shgId: shg.id,
                              memberId: member.id,
                              consentGranted: true,
                            })
                          }
                        >
                          {alreadyApplied
                            ? lang === 'te'
                              ? 'దరఖాస్తు చేయబడింది'
                              : 'Applied'
                            : lang === 'te'
                              ? 'అనుమతితో దరఖాస్తు'
                              : 'Apply Now'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          {appsQuery.isLoading ? (
            <LoadingState />
          ) : appsQuery.isError && !appsQuery.data ? (
            <ErrorState
              isOffline={!online}
              message={(appsQuery.error as Error)?.message || 'Failed to load scheme applications'}
              onRetry={() => void appsQuery.refetch()}
            />
          ) : myApplications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
              <EmptyLedgerIllustration />
              <p className="mt-3 text-[14px] font-semibold text-ink-primary">
                {lang === 'te' ? 'పథక దరఖాస్తులు లేవు' : 'No scheme applications submitted'}
              </p>
              <p className="mt-1 text-[13px] text-ink-muted">
                Browse the Schemes directory to submit a consent-backed application.
              </p>
            </div>
          ) : (
            myApplications.map((app) => (
              <Card key={app.id} className="rounded-2xl shadow-xs">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-[13px]">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-primary">
                      {lang === 'te' && app.scheme.nameTe ? app.scheme.nameTe : app.scheme.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11.5px] text-ink-muted">
                      {app.applicationNumber} • {formatDateShort(app.submittedAt)}
                    </p>
                    <p className="mt-1 text-[12px] text-ink-secondary">
                      Dept Review: {app.departmentVerification}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Scheme Detail & Consent Dialog */}
      <Dialog open={Boolean(selectedScheme)} onOpenChange={(o) => !o && setSelectedScheme(null)}>
        <DialogContent
          title={
            selectedScheme
              ? lang === 'te' && selectedScheme.nameTe
                ? selectedScheme.nameTe
                : selectedScheme.name
              : 'Scheme Details'
          }
          description={
            selectedScheme ? `${selectedScheme.department} • ${selectedScheme.code}` : undefined
          }
          className="max-w-md"
        >
          {selectedScheme && (
            <div className="space-y-4 text-[13px]">
              <div className="rounded-xl border border-brand-200/80 bg-brand-50/70 p-3.5 text-ink-primary">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  {lang === 'te' ? 'ప్రయోజన సారాంశం' : 'Benefit Summary'}
                </p>
                <p className="mt-1 text-ink-secondary">{selectedScheme.benefitSummary}</p>
              </div>

              {(selectedScheme.eligibilityRules || []).length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-line bg-surface-subtle p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {lang === 'te' ? 'శాఖ అర్హత నియమాలు' : 'Department Eligibility Criteria'}
                  </p>
                  {(selectedScheme.eligibilityRules || []).map((r) => (
                    <div key={r.id} className="flex items-start gap-2 text-ink-secondary">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                      <span>
                        {r.description}: <strong className="text-ink-primary">{r.ruleValue}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[11.5px] text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <span>
                  {lang === 'te'
                    ? 'దరఖాస్తు చేయడం ద్వారా DPDP సమ్మతితో మీ సంఘ సభ్యత్వ సారాంశం భాగస్వామ్యం చేయబడుతుంది.'
                    : 'Applying shares your SHG membership summary under DPDP Act explicit consent with status tracking inside IndiraMitra.'}
                </span>
              </p>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] flex-1 rounded-full"
                  onClick={() => setSelectedScheme(null)}
                >
                  {lang === 'te' ? 'మూసివేయండి' : 'Close'}
                </Button>
                <Button
                  type="button"
                  className="min-h-[44px] flex-1 rounded-full bg-brand-700 hover:bg-brand-600 disabled:border disabled:border-brand-200 disabled:bg-brand-50 disabled:text-brand-800 disabled:opacity-100"
                  loading={schemeApplyMut.isPending}
                  disabled={
                    !online ||
                    !shg?.id ||
                    !member.id ||
                    appliedSchemeCodes.has(selectedScheme.code)
                  }
                  onClick={() => {
                    if (!shg?.id) return;
                    schemeApplyMut.mutate({
                      schemeId: selectedScheme.id,
                      shgId: shg.id,
                      memberId: member.id,
                      consentGranted: true,
                    });
                    setSelectedScheme(null);
                  }}
                >
                  {appliedSchemeCodes.has(selectedScheme.code)
                    ? lang === 'te'
                      ? 'దరఖాస్తు చేయబడింది'
                      : 'Applied'
                    : lang === 'te'
                      ? 'అనుమతితో దరఖాస్తు'
                      : 'Apply with Consent'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
