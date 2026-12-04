'use client';

import React from 'react';
import { Download, Receipt } from 'lucide-react';
import { useAuth, useMemberPassbook, useRecordSavingsCollection } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import type { MemberDashboardPayload } from '@/services';
import { RecordSavingsModal } from '../components/RecordSavingsModal';

export function SavingsSection({ data }: { data: MemberDashboardPayload }) {
  const { hasPermission } = useAuth();
  const { member, shg } = data;
  const passbookQuery = useMemberPassbook(member.id);
  const savingsMut = useRecordSavingsCollection();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Digital Savings Passbook"
        description="Every savings entry creates an immutable ledger transaction and verifiable receipt code."
        actions={
          <div className="flex flex-wrap gap-2">
            {hasPermission('savings:collect') && shg?.id && member.id && (
              <RecordSavingsModal
                shgId={shg.id}
                memberId={member.id}
                defaultAmount={shg?.monthlySavingsTarget || '500.00'}
                onSubmit={(body) => savingsMut.mutate(body)}
                loading={savingsMut.isPending}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const rows = passbookQuery.data?.transactions || [];
                const csv =
                  'TransactionNumber,Date,Type,Method,Reference,Amount,BalanceAfter,ReceiptCode\n' +
                  rows
                    .map(
                      (r) =>
                        `"${r.transactionNumber}","${r.transactionDate.slice(0, 10)}","${r.transactionType}","${r.paymentMethod}","${r.transactionReference}",${r.amount},${r.balanceAfter},"${r.receipt?.verificationCode || ''}"`,
                    )
                    .join('\n');
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `passbook-${member.systemMemberCode}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </div>
        }
      />

      {passbookQuery.isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="text-[12px] font-medium text-ink-muted">Savings Account</p>
                <p className="font-mono text-[15px] font-semibold text-ink-primary">
                  {passbookQuery.data?.account?.accountNumber}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] font-medium text-ink-muted">Current Balance</p>
                <p className="font-mono text-[22px] font-semibold text-emerald-800 tabular-nums">
                  {formatCurrencyINR(passbookQuery.data?.account?.currentBalance)}
                </p>
              </div>
            </CardContent>
          </Card>

          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Tx Number</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Method / Reference</TableHead>
                  <TableHead align="right">Amount</TableHead>
                  <TableHead align="right">Balance After</TableHead>
                  <TableHead>Receipt Code</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(passbookQuery.data?.transactions || []).map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {tx.transactionNumber}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateShort(tx.transactionDate)}
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{tx.paymentMethod}</span>
                      <div className="font-mono text-[11px] text-ink-muted">
                        {tx.transactionReference}
                      </div>
                    </TableCell>
                    <TableMoneyCell
                      amount={tx.amount}
                      tone={Number(tx.amount) < 0 ? 'danger' : 'positive'}
                    />
                    <TableMoneyCell amount={tx.balanceAfter} />
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {tx.receipt ? (
                        <span className="inline-flex items-center gap-1">
                          <Receipt className="h-3.5 w-3.5 text-brand-700" />
                          {tx.receipt.verificationCode}
                        </span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={tx.verificationStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      )}
    </div>
  );
}
