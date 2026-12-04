'use client';

import React from 'react';
import { Landmark } from 'lucide-react';
import {
  useApproveLoan,
  useAuth,
  useDisburseLoan,
  useLoanApplications,
  useLoanRepayment,
  useLoans,
} from '@/hooks';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableMoneyCell,
  TableRow,
} from '@/components/ui/data-table';

export function AdminLoansView() {
  const { hasPermission } = useAuth();
  const appsQuery = useLoanApplications();
  const loansQuery = useLoans();
  const approveMut = useApproveLoan();
  const disburseMut = useDisburseLoan();
  const repayMut = useLoanRepayment();

  if (loansQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Loan Management & Disbursements"
        description="Maker-checker loan approvals, EMI generation, and separated principal/interest balances."
      />

      <section className="space-y-3">
        <h2 className="section-title">Loan Applications Queue</h2>
        {(appsQuery.data || []).length === 0 ? (
          <EmptyState title="No applications" description="No loan applications found in scope." />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Application #</TableHead>
                  <TableHead>Member / SHG</TableHead>
                  <TableHead>Lender Category</TableHead>
                  <TableHead align="right">Requested Principal</TableHead>
                  <TableHead>Resolution Ref</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(appsQuery.data || []).map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {a.applicationNumber}
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-ink-primary">{a.member?.fullName}</p>
                      <p className="text-[11px] text-ink-muted">{a.shg?.name}</p>
                    </TableCell>
                    <TableCell>{a.lenderCategory.replace(/_/g, ' ')}</TableCell>
                    <TableMoneyCell amount={a.requestedPrincipal} />
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {a.groupResolutionRef}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={a.status} />
                    </TableCell>
                    <TableCell align="right">
                      {hasPermission('loan:approve') && a.status === 'SUBMITTED' ? (
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            loading={approveMut.isPending}
                            onClick={() =>
                              approveMut.mutate({
                                id: a.id,
                                payload: {
                                  decision: 'APPROVED',
                                  remarks: 'APPROVED by authorized loan administrator',
                                },
                              })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            loading={approveMut.isPending}
                            onClick={() =>
                              approveMut.mutate({
                                id: a.id,
                                payload: {
                                  decision: 'REJECTED',
                                  remarks: 'REJECTED by authorized loan administrator',
                                },
                              })
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[12px] text-ink-muted">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <Landmark className="h-4 w-4 text-brand-700" /> Loan Accounts Portfolio
        </h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Loan #</TableHead>
                <TableHead>Member / SHG</TableHead>
                <TableHead align="right">Sanctioned</TableHead>
                <TableHead align="right">Out. Principal</TableHead>
                <TableHead align="right">Out. Interest</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(loansQuery.data || []).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {l.loanNumber}
                  </TableCell>
                  <TableCell>
                    <p className="font-semibold text-ink-primary">{l.member?.fullName}</p>
                    <p className="text-[11px] text-ink-muted">{l.shg?.name}</p>
                  </TableCell>
                  <TableMoneyCell amount={l.sanctionedPrincipal} />
                  <TableMoneyCell amount={l.outstandingPrincipal} tone="warning" />
                  <TableMoneyCell amount={l.outstandingInterest} />
                  <TableCell>
                    <StatusBadge status={l.status} />
                  </TableCell>
                  <TableCell align="right">
                    <div className="inline-flex gap-1.5">
                      {hasPermission('loan:disburse') && l.status === 'SANCTIONED' && (
                        <Button
                          size="sm"
                          loading={disburseMut.isPending}
                          onClick={() =>
                            disburseMut.mutate({
                              id: l.id,
                              payload: {
                                mode: 'BANK_TRANSFER',
                                disbursementDate: new Date().toISOString().slice(0, 10),
                              },
                            })
                          }
                        >
                          Disburse &amp; Gen EMI
                        </Button>
                      )}
                      {hasPermission('loan:repay') && ['ACTIVE', 'OVERDUE'].includes(l.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={repayMut.isPending}
                          onClick={() =>
                            repayMut.mutate({
                              id: l.id,
                              payload: {
                                loanAccountId: l.id,
                                amount: l.schedules?.[0]?.installments?.[0]?.totalDue || '2000.00',
                                paymentMethod: 'BANK_TRANSFER',
                                paymentReference: `REP-ADM-${Date.now().toString().slice(-6)}`,
                                repaymentDate: new Date().toISOString().slice(0, 10),
                                feePortion: '0.00',
                                idempotencyKey: `IDEM-REP-${crypto.randomUUID()}`,
                              },
                            })
                          }
                        >
                          Post Next EMI
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </section>
    </div>
  );
}
