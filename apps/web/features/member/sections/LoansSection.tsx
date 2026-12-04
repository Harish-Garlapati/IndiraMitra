'use client';

import React from 'react';
import { useApplyLoan, useAuth, useLoanApplications, useLoans } from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';
import { LoanRequestModal } from '../components/LoanRequestModal';
import { LoanScheduleModal } from '../components/LoanScheduleModal';

export function LoansSection({ data }: { data: MemberDashboardPayload }) {
  const { hasPermission } = useAuth();
  const { member, shg } = data;
  const loansQuery = useLoans();
  const loanAppsQuery = useLoanApplications();
  const loanAppMut = useApplyLoan();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Loans & EMI Repayment Schedule"
        description="Principal, interest, and fees are accounted separately. SakhiSetu records SHG & partner-lender schedules without independently sanctioning credit."
        actions={
          shg?.id &&
          member.id && (
            <LoanRequestModal
              shgId={shg.id}
              memberId={member.id}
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
            .filter((l) => l.memberId === member.id || hasPermission('loan:approve'))
            .slice(0, 8)
            .map((loan) => (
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
                  {(loanAppsQuery.data || []).slice(0, 6).map((app) => (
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
  );
}
