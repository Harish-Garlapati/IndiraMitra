'use client';

import React from 'react';
import {
  useAuth,
  useSchemeApplications,
  useSchemeBenefits,
  useSchemes,
  useUpdateSchemeStatus,
} from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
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

export function AdminSchemesView() {
  const { hasPermission } = useAuth();
  const schemesQuery = useSchemes();
  const appsQuery = useSchemeApplications();
  const benefitsQuery = useSchemeBenefits();
  const statusMut = useUpdateSchemeStatus();

  if (schemesQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Government Schemes (Demo Reference Catalogue)"
        description="Eligibility tracking & benefit logs; external official department verification is explicitly flagged."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {(schemesQuery.data || []).map((s) => (
          <Card key={s.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>{s.name}</CardTitle>
                  <CardDescription>
                    {s.department} • {s.code}
                  </CardDescription>
                </div>
                <StatusBadge status="DEMO" />
              </div>
            </CardHeader>
            <CardContent className="text-[13px] text-ink-secondary">{s.benefitSummary}</CardContent>
          </Card>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="section-title">Scheme Applications</h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Application #</TableHead>
                <TableHead>Scheme</TableHead>
                <TableHead>Member / SHG</TableHead>
                <TableHead>Dept Verification</TableHead>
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
                  <TableCell className="font-semibold text-ink-primary">{a.scheme?.name}</TableCell>
                  <TableCell>
                    <p>{a.member?.fullName}</p>
                    <p className="text-[11px] text-ink-muted">{a.shg?.name}</p>
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-ink-muted">
                    {a.departmentVerification}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell align="right">
                    {hasPermission('scheme:administer') && a.status === 'SUBMITTED' ? (
                      <Button
                        size="sm"
                        loading={statusMut.isPending}
                        onClick={() =>
                          statusMut.mutate({
                            id: a.id,
                            payload: { status: 'APPROVED_DEMO', remarks: 'Demo scheme workflow update' },
                          })
                        }
                      >
                        Mark Demo Approved
                      </Button>
                    ) : (
                      <span className="text-[12px] text-ink-muted">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </section>

      <section className="space-y-3">
        <h2 className="section-title">Tracked Benefits ({benefitsQuery.data?.length || 0})</h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Member</TableHead>
                <TableHead>Scheme</TableHead>
                <TableHead>Disbursement Ref</TableHead>
                <TableHead align="right">Benefit Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(benefitsQuery.data || []).map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-semibold">{b.member?.fullName}</TableCell>
                  <TableCell>{b.schemeApplication?.scheme?.name}</TableCell>
                  <TableCell className="font-mono text-[12px] text-ink-muted">
                    {b.disbursementRef || '—'}
                  </TableCell>
                  <TableMoneyCell amount={b.amount} tone="positive" />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </section>
    </div>
  );
}
