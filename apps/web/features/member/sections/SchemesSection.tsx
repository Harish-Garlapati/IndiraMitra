'use client';

import React from 'react';
import { useApplyScheme, useI18n, useSchemes } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import { Alert } from '@/components/ui/alert';
import type { MemberDashboardPayload } from '@/services';

export function SchemesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const { member, shg } = data;
  const schemesQuery = useSchemes();
  const schemeApplyMut = useApplyScheme();

  return (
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
          {(schemesQuery.data || []).map((s) => (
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
                  {(s.eligibilityRules || []).map((r) => (
                    <li key={r.id}>
                      • {r.description} ({r.ruleValue})
                    </li>
                  ))}
                </ul>
                <Button
                  size="sm"
                  loading={schemeApplyMut.isPending}
                  disabled={!shg?.id || !member.id}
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
                  Apply with Consent
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
