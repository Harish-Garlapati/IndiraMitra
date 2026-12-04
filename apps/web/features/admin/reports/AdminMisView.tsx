'use client';

import React from 'react';
import { Download } from 'lucide-react';
import { useAdminSummary, useExportReportCsv } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { ReportExportType } from '@/services';

const EXPORT_CARDS: { type: ReportExportType; title: string; desc: string }[] = [
  {
    type: 'shg-performance',
    title: 'SHG Performance Report',
    desc: 'Geography, member counts, corpus savings, grade and verification status.',
  },
  {
    type: 'savings-collection',
    title: 'Monthly Savings Collection Report',
    desc: 'Target vs collected totals per SHG and month.',
  },
  {
    type: 'loan-portfolio',
    title: 'Loan Portfolio & Outstanding Report',
    desc: 'Separated outstanding principal and interest across lender categories.',
  },
];

export function AdminMisView() {
  const { data: summary, isLoading } = useAdminSummary();
  const exportMut = useExportReportCsv();

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="MIS & Exportable Reports"
        description="All general MIS exports automatically exclude unmasked personal contact or bank details."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {EXPORT_CARDS.map((r) => (
          <Card key={r.type}>
            <CardHeader>
              <CardTitle>{r.title}</CardTitle>
              <CardDescription>{r.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                size="sm"
                variant="outline"
                loading={exportMut.isPending}
                onClick={() => exportMut.mutate(r.type)}
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="section-title">District Summary Snapshot</h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>District</TableHead>
                <TableHead align="right">SHGs</TableHead>
                <TableHead align="right">Members</TableHead>
                <TableHead align="right">Savings Corpus</TableHead>
                <TableHead align="right">Loan Principal Out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(summary?.districtPerformance || []).map((d) => (
                <TableRow key={d.districtId}>
                  <TableCell className="font-semibold text-ink-primary">{d.districtName}</TableCell>
                  <TableCell align="right" className="font-mono tabular-nums">
                    {d.shgCount}
                  </TableCell>
                  <TableCell align="right" className="font-mono tabular-nums">
                    {d.memberCount}
                  </TableCell>
                  <TableMoneyCell amount={d.totalSavings} tone="positive" />
                  <TableMoneyCell amount={d.loanOutstanding} tone="warning" />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </section>
    </div>
  );
}
