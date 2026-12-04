'use client';

import React, { useState } from 'react';
import { Banknote, RotateCcw } from 'lucide-react';
import {
  useAuth,
  useRecordSavingsCollection,
  useSavingsAdjustment,
  useShgSavingsLedger,
  useShgs,
} from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Select } from '@/components/ui/form-controls';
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
import type { SavingsTransactionItem } from '@/services';
import { PostCollectionModal } from './PostCollectionModal';

export function AdminSavingsView() {
  const { hasPermission } = useAuth();
  const [selectedShgId, setSelectedShgId] = useState(1);
  const [reverseTarget, setReverseTarget] = useState<SavingsTransactionItem | null>(null);

  const shgsQuery = useShgs({ limit: 30 });
  const ledgerQuery = useShgSavingsLedger(selectedShgId);
  const collectMut = useRecordSavingsCollection();
  const reverseMut = useSavingsAdjustment();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Savings & Double-Entry Ledger"
        description="Immutable transaction history with separate non-destructive reversal entries."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-64"
              value={selectedShgId}
              onChange={(e) => setSelectedShgId(Number(e.target.value))}
              aria-label="Select SHG Ledger"
            >
              {(shgsQuery.data?.items || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            {hasPermission('savings:collect') && (
              <PostCollectionModal
                shgId={selectedShgId}
                members={ledgerQuery.data?.memberAccounts || []}
                onSubmit={(b) => collectMut.mutate(b)}
                loading={collectMut.isPending}
              />
            )}
          </div>
        }
      />

      {ledgerQuery.isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-brand-700" />
                    {ledgerQuery.data?.shg?.name}
                  </CardTitle>
                  <CardDescription>
                    Monthly Savings Target:{' '}
                    <span className="font-mono font-medium">
                      {formatCurrencyINR(ledgerQuery.data?.shg?.monthlySavingsTarget)}
                    </span>{' '}
                    per member
                  </CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    SHG Corpus Balance
                  </p>
                  <p className="font-mono text-[20px] font-semibold text-brand-700 tabular-nums">
                    {formatCurrencyINR(ledgerQuery.data?.corpusAccount?.currentBalance)}
                  </p>
                </div>
              </div>
            </CardHeader>
          </Card>

          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Tx Number</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Type / Method</TableHead>
                  <TableHead align="right">Amount</TableHead>
                  <TableHead align="right">Balance After</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(ledgerQuery.data?.transactions || []).slice(0, 40).map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {tx.transactionNumber}
                    </TableCell>
                    <TableCell className="font-medium text-ink-primary">
                      {tx.member?.fullName || 'Corpus'}
                    </TableCell>
                    <TableCell>
                      <span>
                        {tx.transactionType} • {tx.paymentMethod}
                      </span>
                      <div className="font-mono text-[11px] text-ink-muted">
                        {tx.transactionReference}
                      </div>
                    </TableCell>
                    <TableMoneyCell
                      amount={tx.amount}
                      tone={Number(tx.amount) < 0 ? 'danger' : 'positive'}
                    />
                    <TableMoneyCell amount={tx.balanceAfter} />
                    <TableCell>
                      <StatusBadge
                        status={tx.isReversed ? 'REJECTED' : tx.verificationStatus}
                        label={tx.isReversed ? 'REVERSED' : tx.verificationStatus}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {hasPermission('savings:reverse') &&
                      !tx.isReversed &&
                      tx.transactionType === 'DEPOSIT' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setReverseTarget(tx)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Reverse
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
        </div>
      )}

      <ConfirmDialog
        open={Boolean(reverseTarget)}
        onOpenChange={(open) => !open && setReverseTarget(null)}
        title="Post Financial Reversal Entry"
        description={
          reverseTarget
            ? `This creates an append-only reversal adjustment for ${reverseTarget.transactionNumber} (${formatCurrencyINR(reverseTarget.amount)}) without deleting historical records.`
            : ''
        }
        confirmLabel="Post Reversal"
        loading={reverseMut.isPending}
        onConfirm={() => {
          if (reverseTarget) {
            reverseMut.mutate({
              originalTransactionId: reverseTarget.id,
              adjustmentType: 'REVERSAL',
              amount: reverseTarget.amount,
              reason: 'Authorized ledger correction reversal from Admin console',
              idempotencyKey: `REV-${reverseTarget.id}-${Date.now()}`,
            });
          }
        }}
      />
    </div>
  );
}
