'use client';

import React from 'react';
import { ShieldCheck, User } from 'lucide-react';
import { useMemberDetail } from '@/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';

export function ProfileSection({ data }: { data: MemberDashboardPayload }) {
  const { member } = data;
  const memberProfileQuery = useMemberDetail(member.id);

  return (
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
            <p>
              Full Name: <strong>{member.fullName}</strong>
            </p>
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
            {(memberProfileQuery.data?.bankAccounts || []).map((b) => (
              <p key={b.publicId}>
                {b.bankName} ({b.ifscCode}):{' '}
                <span className="font-mono font-semibold">{b.accountMasked}</span>
              </p>
            ))}
            {(memberProfileQuery.data?.consents || []).map((c) => (
              <p key={c.publicId} className="flex items-center gap-1.5 text-emerald-800">
                <ShieldCheck className="h-4 w-4 shrink-0" /> {c.consentType} ({c.policyVersion})
              </p>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
