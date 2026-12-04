'use client';

import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useAuth, useCreateMember, useMembers, useVerifyMember } from '@/hooks';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { SearchInput } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import {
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
import { RegisterMemberModal } from './RegisterMemberModal';

export function AdminMembersView() {
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const membersQuery = useMembers({ search: search || undefined, page, limit: 15 });
  const createMut = useCreateMember();
  const verifyMut = useVerifyMember();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Member Management"
        description="Synthetic member roster with masked phones, DPDP consent tracking, and verification."
        actions={
          hasPermission('member:create') && (
            <RegisterMemberModal
              onSubmit={(b) => createMut.mutate(b)}
              loading={createMut.isPending}
            />
          )
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Search member name or code..."
        className="max-w-sm"
      />

      {membersQuery.isLoading ? (
        <LoadingState />
      ) : membersQuery.isError ? (
        <ErrorState
          message={(membersQuery.error as Error).message}
          onRetry={() => membersQuery.refetch()}
        />
      ) : (membersQuery.data?.items || []).length === 0 ? (
        <EmptyState
          title="No members found"
          description="No SHG members matched your search criteria."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Member Code</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead>SHG</TableHead>
                <TableHead>Phone (Masked)</TableHead>
                <TableHead align="right">Savings Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead align="right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(membersQuery.data?.items || []).map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {m.systemMemberCode}
                  </TableCell>
                  <TableCell className="font-semibold text-ink-primary">{m.fullName}</TableCell>
                  <TableCell className="text-ink-secondary">
                    {m.memberships?.[0]?.shg?.name || '—'}
                  </TableCell>
                  <TableCell className="font-mono text-[12px] text-ink-muted">
                    {m.phoneMasked}
                  </TableCell>
                  <TableMoneyCell
                    amount={m.savingsAccounts?.[0]?.currentBalance || 0}
                    tone="positive"
                  />
                  <TableCell>
                    <StatusBadge status={m.verificationStatus} />
                  </TableCell>
                  <TableCell align="right">
                    {hasPermission('member:verify') && m.verificationStatus === 'PENDING' ? (
                      <Button
                        size="sm"
                        variant="success"
                        loading={verifyMut.isPending}
                        onClick={() => verifyMut.mutate({ id: m.id })}
                      >
                        <Check className="h-3.5 w-3.5" /> Verify
                      </Button>
                    ) : (
                      <span className="text-[12px] text-ink-muted">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            page={membersQuery.data?.meta?.page || 1}
            totalPages={membersQuery.data?.meta?.totalPages || 1}
            totalItems={membersQuery.data?.meta?.total || 0}
            onPageChange={setPage}
          />
        </TableContainer>
      )}
    </div>
  );
}
