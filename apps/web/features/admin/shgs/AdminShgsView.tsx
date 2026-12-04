'use client';

import React, { useMemo, useState } from 'react';
import { Building2, Check, X } from 'lucide-react';
import { useAuth, useCreateShg, useShgDetail, useShgs, useVerifyShg } from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ConfirmDialog } from '@/components/ui/dialog';
import { SearchInput, Select } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import {
  SortableHead,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableMoneyCell,
  TablePagination,
  TableRow,
} from '@/components/ui/data-table';
import { RegisterShgModal } from './RegisterShgModal';

export function AdminShgsView() {
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const [classification, setClassification] = useState('');
  const [page, setPage] = useState(1);
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedShgId, setSelectedShgId] = useState<number | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);

  const shgsQuery = useShgs({
    search: search || undefined,
    classification: classification || undefined,
    page,
    limit: 12,
  });
  const detailQuery = useShgDetail(selectedShgId);
  const createMut = useCreateShg();
  const verifyMut = useVerifyShg();

  const sortedItems = useMemo(() => {
    const list = [...(shgsQuery.data?.items || [])];
    list.sort((a, b) => (sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
    return list;
  }, [shgsQuery.data?.items, sortAsc]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Registry"
        description="Geographically scoped Self Help Groups with corpus balances, leadership, and verification status."
        actions={
          hasPermission('shg:create') && (
            <RegisterShgModal onSubmit={(b) => createMut.mutate(b)} loading={createMut.isPending} />
          )
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search SHG name or code..."
          className="w-full sm:w-80"
        />
        <Select
          className="w-full sm:w-44"
          value={classification}
          onChange={(e) => {
            setClassification(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by Rural or Urban"
        >
          <option value="">All Rural &amp; Urban</option>
          <option value="RURAL">Rural</option>
          <option value="URBAN">Urban</option>
        </Select>
      </div>

      {shgsQuery.isLoading ? (
        <LoadingState />
      ) : shgsQuery.isError ? (
        <ErrorState message={(shgsQuery.error as Error).message} onRetry={() => shgsQuery.refetch()} />
      ) : sortedItems.length === 0 ? (
        <EmptyState
          title="No SHGs match your filter"
          description="Try clearing the search query or changing the classification filter."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setClassification('');
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Group Code</TableHead>
                <SortableHead
                  label="SHG Name"
                  active
                  direction={sortAsc ? 'asc' : 'desc'}
                  onClick={() => setSortAsc((s) => !s)}
                />
                <TableHead>Geography</TableHead>
                <TableHead align="right">Members</TableHead>
                <TableHead align="right">Corpus Savings</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedItems.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {s.groupCode}
                  </TableCell>
                  <TableCell>
                    <p className="font-semibold text-ink-primary">{s.name}</p>
                    <p className="text-[11px] text-ink-muted">{s.classification}</p>
                  </TableCell>
                  <TableCell className="text-ink-secondary">
                    {s.village?.name || s.ulb?.name}, {s.mandal?.name}, {s.district?.name}
                  </TableCell>
                  <TableCell align="right" className="font-mono tabular-nums">
                    {s._count?.memberships || 0}
                  </TableCell>
                  <TableMoneyCell
                    amount={s.savingsAccounts?.[0]?.currentBalance || 0}
                    tone="positive"
                  />
                  <TableCell>
                    <StatusBadge status={s.verificationStatus} />
                  </TableCell>
                  <TableCell align="right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setSelectedShgId(s.id)}>
                        View Details
                      </Button>
                      {hasPermission('shg:verify') && s.verificationStatus === 'PENDING' && (
                        <>
                          <Button
                            size="sm"
                            variant="success"
                            loading={verifyMut.isPending}
                            onClick={() =>
                              verifyMut.mutate({
                                id: s.id,
                                decision: 'VERIFIED',
                                notes: 'Approved via Admin Registry',
                              })
                            }
                          >
                            <Check className="h-3.5 w-3.5" /> Verify
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            aria-label={`Reject ${s.name}`}
                            onClick={() => setRejectTargetId(s.id)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            page={shgsQuery.data?.meta?.page || 1}
            totalPages={shgsQuery.data?.meta?.totalPages || 1}
            totalItems={shgsQuery.data?.meta?.total || sortedItems.length}
            onPageChange={setPage}
          />
        </TableContainer>
      )}

      {selectedShgId && detailQuery.data && (
        <Card className="border-brand-200">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-brand-700" />
                {detailQuery.data.name} ({detailQuery.data.groupCode})
              </CardTitle>
              <Button size="sm" variant="ghost" onClick={() => setSelectedShgId(null)}>
                Close
              </Button>
            </div>
            <CardDescription>
              Leadership:{' '}
              {(detailQuery.data.leadership || [])
                .map((l) => `${l.designation}: ${l.member?.fullName}`)
                .join(' • ') || 'Not assigned'}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-[13px] sm:grid-cols-3">
            <div>
              <span className="text-ink-muted">Active Members</span>
              <p className="font-semibold tabular-nums">
                {detailQuery.data.memberships?.length || 0}
              </p>
            </div>
            <div>
              <span className="text-ink-muted">Monthly Savings Target</span>
              <p className="font-mono font-semibold tabular-nums">
                {formatCurrencyINR(detailQuery.data.monthlySavingsTarget)}
              </p>
            </div>
            <div>
              <span className="text-ink-muted">Bank Account (Masked)</span>
              <p className="font-mono text-[12px]">
                {(detailQuery.data.bankAccounts || [])
                  .map((b) => `${b.bankName} (${b.accountMasked})`)
                  .join(', ') || 'None'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(rejectTargetId)}
        onOpenChange={(open) => !open && setRejectTargetId(null)}
        title="Reject SHG Verification"
        description="Rejecting this SHG marks its verification status as REJECTED and logs an immutable audit event."
        confirmLabel="Confirm Rejection"
        onConfirm={() => {
          if (rejectTargetId) {
            verifyMut.mutate({
              id: rejectTargetId,
              decision: 'REJECTED',
              notes: 'Missing resolution copy',
            });
          }
        }}
      />
    </div>
  );
}
