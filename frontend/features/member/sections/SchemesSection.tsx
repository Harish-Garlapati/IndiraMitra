'use client';

import React from 'react';
import { useApplyScheme, useI18n, useOnlineStatus, useSchemes } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { Alert } from '@/components/ui/alert';
import type { MemberDashboardPayload } from '@/services';

export function SchemesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const schemesQuery = useSchemes();
  const schemeApplyMut = useApplyScheme();
  const schemes = schemesQuery.data || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {lang === 'te' ? 'ప్రభుత్వ పథకాలు (డెమో)' : 'Government Schemes (Demo Directory)'}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'సంక్షేమ పథకాల వివరాలు మరియు అనుమతి ఆధారిత దరఖాస్తులు.'
            : 'Browse indicative welfare & credit linkage schemes and submit consent-based tracking requests.'}
        </p>
      </div>

      <Alert variant="warning">
        Scheme entries below are prototype catalogue references. Eligibility is not officially
        verified unless confirmed by an authorized government department.
      </Alert>

      {schemesQuery.isLoading ? (
        <LoadingState />
      ) : schemes.length === 0 ? (
        <EmptyState title="No schemes listed" description="Scheme catalogue is currently empty." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {schemes.map((s) => (
            <Card key={s.id} className="rounded-2xl shadow-xs">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-[15px]">
                      {lang === 'te' && s.nameTe ? s.nameTe : s.name}
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {s.department} • {s.code}
                    </CardDescription>
                  </div>
                  <StatusBadge status="DEMO" />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px]">
                <p className="text-ink-secondary">{s.benefitSummary}</p>
                <ul className="space-y-1 text-[12px] text-ink-muted">
                  {(s.eligibilityRules || []).map((r) => (
                    <li key={r.id}>
                      • {r.description} ({r.ruleValue})
                    </li>
                  ))}
                </ul>
                <Button
                  size="sm"
                  className="min-h-[44px] w-full rounded-xl sm:w-auto"
                  loading={schemeApplyMut.isPending}
                  disabled={!online || !shg?.id || !member.id}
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
                  {lang === 'te' ? 'అనుమతితో దరఖాస్తు చేయండి' : 'Apply with Consent'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
