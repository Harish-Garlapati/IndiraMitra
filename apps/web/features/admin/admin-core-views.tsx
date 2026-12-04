'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Calendar, Check, MapPin, Plus, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, SearchInput, Select, Textarea } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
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

export function AdminGeographyView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['geo-tree'],
    queryFn: () => apiFetch<{ states: any[] }>('/geography/tree'),
  });

  const addDistrictMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/geography/districts', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'District created' });
      qc.invalidateQueries({ queryKey: ['geo-tree'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Creation failed', description: e.message }),
  });

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Geographical Hierarchy"
        description="State → District → Mandal → Panchayat / Village & Urban Local Bodies."
        actions={
          hasPermission('geography:manage') && (
            <AddDistrictModal
              stateId={data?.states?.[0]?.id || 1}
              onSubmit={(b) => addDistrictMut.mutate(b)}
              loading={addDistrictMut.isPending}
            />
          )
        }
      />

      {(data?.states || []).map((st) => (
        <Card key={st.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {st.name} <span className="font-mono text-[12px] text-ink-muted">({st.code})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(st.districts || []).map((dist: any) => (
              <div key={dist.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[15px] font-semibold text-ink-primary">
                    {dist.name}{' '}
                    <span className="font-mono text-[12px] font-normal text-ink-muted">
                      ({dist.code})
                    </span>
                  </h4>
                  <span className="text-[12px] text-ink-muted">
                    {dist.mandals?.length || 0} Mandals • {dist.urbanLocalBodies?.length || 0} ULBs
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(dist.mandals || []).map((m: any) => (
                    <div
                      key={m.id}
                      className="rounded-lg border border-line bg-surface-subtle p-3 text-[13px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink-primary">{m.name}</span>
                        <StatusBadge status={m.classification} />
                      </div>
                      <p className="mt-1.5 text-[12px] text-ink-secondary">
                        Villages:{' '}
                        {(m.villages || []).map((v: any) => v.name).join(', ') ||
                          'Urban Ward Structure'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function AddDistrictModal({
  stateId,
  onSubmit,
  loading,
}: {
  stateId: number;
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Add Demo District
        </Button>
      </DialogTrigger>
      <DialogContent title="Add Demo District">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ stateId, code, name });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>District Code</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="KHM_DEMO"
              required
            />
          </div>
          <div>
            <Label required>District Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Khammam (Demo)"
              required
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Create District
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminOrganizationsView() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => apiFetch<any[]>('/organizations'),
  });
  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Federation & Organizational Units"
        description="Registered SHG federation hierarchy and organizational mapping."
      />
      {(data || []).map((org) => (
        <Card key={org.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{org.name}</CardTitle>
                <CardDescription>
                  {org.code} • {org.orgType} • {org._count?.shgs || 0} linked SHGs
                </CardDescription>
              </div>
              <StatusBadge status="DEMO" label={org.isOfficial ? 'Official' : 'Independent Prototype'} />
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(org.units || []).map((u: any) => (
              <div key={u.id} className="rounded-lg border border-line bg-surface-subtle p-3.5 text-[13px]">
                <p className="font-semibold text-ink-primary">{u.name}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted">
                  {u.code} • {u.unitLevel}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function AdminShgsView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const [search, setSearch] = useState('');
  const [classification, setClassification] = useState('');
  const [page, setPage] = useState(1);
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedShgId, setSelectedShgId] = useState<number | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);

  const shgsQuery = useQuery({
    queryKey: ['admin-shgs', search, classification, page],
    queryFn: () => {
      const p = new URLSearchParams();
      if (search) p.set('search', search);
      if (classification) p.set('classification', classification);
      p.set('page', String(page));
      p.set('limit', '12');
      return apiFetch<{ items: any[]; meta: any }>(`/shgs?${p.toString()}`);
    },
  });

  const detailQuery = useQuery({
    queryKey: ['admin-shg-detail', selectedShgId],
    queryFn: () => apiFetch<any>(`/shgs/${selectedShgId}`),
    enabled: Boolean(selectedShgId),
  });

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/shgs', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'SHG Registered',
        description: 'Queued for Maker-Checker verification.',
      });
      qc.invalidateQueries({ queryKey: ['admin-shgs'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const verifyMut = useMutation({
    mutationFn: ({ id, decision, notes }: { id: number; decision: 'VERIFIED' | 'REJECTED'; notes: string }) =>
      apiFetch(`/shgs/${id}/verify`, { method: 'POST', body: JSON.stringify({ decision, notes }) }),
    onSuccess: (_d, vars) => {
      pushToast({
        tone: 'success',
        title: `SHG ${vars.decision}`,
        description: 'Verification record and audit trail saved.',
      });
      qc.invalidateQueries({ queryKey: ['admin-shgs'] });
      qc.invalidateQueries({ queryKey: ['admin-shg-detail'] });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Verification Blocked', description: e.message }),
  });

  const sortedItems = useMemo(() => {
    const list = [...(shgsQuery.data?.items || [])];
    list.sort((a, b) =>
      sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
    );
    return list;
  }, [shgsQuery.data?.items, sortAsc]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Registry"
        description="Geographically scoped Self Help Groups with corpus balances, leadership, and verification status."
        actions={
          hasPermission('shg:create') && (
            <RegisterShgModal
              onSubmit={(b) => createMut.mutate(b)}
              loading={createMut.isPending}
            />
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
            <Button variant="outline" size="sm" onClick={() => { setSearch(''); setClassification(''); }}>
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
                .map((l: any) => `${l.designation}: ${l.member?.fullName}`)
                .join(' • ') || 'Not assigned'}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-[13px] sm:grid-cols-3">
            <div>
              <span className="text-ink-muted">Active Members</span>
              <p className="font-semibold tabular-nums">{detailQuery.data.memberships?.length || 0}</p>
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
                  .map((b: any) => `${b.bankName} (${b.accountMasked})`)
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

function RegisterShgModal({
  onSubmit,
  loading,
}: {
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [groupCode, setGroupCode] = useState(`SHG-TS-${Date.now().toString().slice(-4)}`);
  const [classification, setClassification] = useState('RURAL');
  const [target, setTarget] = useState('500.00');
  const { data: districts } = useQuery({
    queryKey: ['geo-districts'],
    queryFn: () => apiFetch<any[]>('/geography/districts'),
  });
  const [districtId, setDistrictId] = useState('1');
  const { data: mandals } = useQuery({
    queryKey: ['geo-mandals', districtId],
    queryFn: () => apiFetch<any[]>(`/geography/mandals?districtId=${districtId}`),
    enabled: Boolean(districtId),
  });
  const [mandalId, setMandalId] = useState('1');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Create SHG
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Register New SHG"
        description="Creates an SHG corpus account and routes verification through Maker-Checker approval."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              name,
              groupCode,
              classification,
              formationDate: new Date().toISOString().slice(0, 10),
              monthlySavingsTarget: target,
              stateId: 1,
              districtId: Number(districtId),
              mandalId: Number(mandalId),
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>SHG Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vidya Mahila Sangham (Demo)"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Group Code</Label>
              <Input value={groupCode} onChange={(e) => setGroupCode(e.target.value)} required />
            </div>
            <div>
              <Label>Classification</Label>
              <Select value={classification} onChange={(e) => setClassification(e.target.value)}>
                <option value="RURAL">Rural</option>
                <option value="URBAN">Urban</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>District</Label>
              <Select value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
                {(districts || []).map((d: any) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Mandal</Label>
              <Select value={mandalId} onChange={(e) => setMandalId(e.target.value)}>
                {(mandals || []).map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label required>Monthly Savings Target (INR)</Label>
            <Input value={target} onChange={(e) => setTarget(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Create SHG (Pending Verification)
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminMembersView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const membersQuery = useQuery({
    queryKey: ['admin-members', search, page],
    queryFn: () =>
      apiFetch<{ items: any[]; meta: any }>(
        `/members?page=${page}&limit=15${search ? `&search=${encodeURIComponent(search)}` : ''}`,
      ),
  });

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/members', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Member Added',
        description: 'Recorded with DPDP consent & personal savings account.',
      });
      qc.invalidateQueries({ queryKey: ['admin-members'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  const verifyMut = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/members/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision: 'VERIFIED', notes: 'Admin verified' }),
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Member Verified' });
      qc.invalidateQueries({ queryKey: ['admin-members'] });
    },
  });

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
                        onClick={() => verifyMut.mutate(m.id)}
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

function RegisterMemberModal({
  onSubmit,
  loading,
}: {
  onSubmit: (b: Record<string, unknown>) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [shgId, setShgId] = useState('1');
  const [fullName, setFullName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [phone, setPhone] = useState('9000012345');
  const [designation, setDesignation] = useState('MEMBER');
  const { data: shgs } = useQuery({
    queryKey: ['shgs-dropdown'],
    queryFn: () => apiFetch<{ items: any[] }>('/shgs?limit=30'),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Add Member
        </Button>
      </DialogTrigger>
      <DialogContent title="Register SHG Member (DPDP Consent Required)">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId: Number(shgId),
              fullName,
              guardianName,
              phone,
              dateOfBirth: '1992-05-15',
              gender: 'FEMALE',
              socialCategory: 'BC',
              designation,
              consentAccepted: true,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>SHG</Label>
            <Select value={shgId} onChange={(e) => setShgId(e.target.value)}>
              {(shgs?.items || []).map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label required>Full Name</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <Label required>Guardian Name</Label>
            <Input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Synthetic Phone (10 digits)</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <div>
              <Label>Designation</Label>
              <Select value={designation} onChange={(e) => setDesignation(e.target.value)}>
                <option value="MEMBER">Member</option>
                <option value="PRESIDENT">President</option>
                <option value="SECRETARY">Secretary</option>
                <option value="TREASURER">Treasurer</option>
              </Select>
            </div>
          </div>
          <p className="text-[12px] text-ink-muted">
            Submitting records DPDP privacy notice &amp; consent v1.0-demo.
          </p>
          <Button type="submit" className="w-full" loading={loading}>
            Create Member
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminMeetingsView() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const [shgId, setShgId] = useState('1');
  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('Gram Panchayat Bhavan');
  const [agenda, setAgenda] = useState('Monthly savings tally, loan resolution & training update');

  const meetingsQuery = useQuery({
    queryKey: ['admin-meetings'],
    queryFn: () => apiFetch<any[]>('/meetings'),
  });
  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/meetings', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      setOpen(false);
      pushToast({ tone: 'success', title: 'Meeting Scheduled' });
      qc.invalidateQueries({ queryKey: ['admin-meetings'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  if (meetingsQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Meetings & Governance"
        description="Schedules, attendance counts, minutes, and group resolutions."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> Schedule Meeting
              </Button>
            </DialogTrigger>
            <DialogContent title="Schedule SHG Meeting">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createMut.mutate({
                    shgId: Number(shgId),
                    title,
                    meetingType: 'REGULAR_MONTHLY',
                    scheduledAt: new Date(Date.now() + 86400_000 * 3).toISOString(),
                    venue,
                    agenda,
                  });
                }}
                className="space-y-4"
              >
                <div>
                  <Label required>SHG ID</Label>
                  <Input value={shgId} onChange={(e) => setShgId(e.target.value)} required />
                </div>
                <div>
                  <Label required>Meeting Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div>
                  <Label required>Venue</Label>
                  <Input value={venue} onChange={(e) => setVenue(e.target.value)} required />
                </div>
                <div>
                  <Label required>Agenda</Label>
                  <Textarea value={agenda} onChange={(e) => setAgenda(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full" loading={createMut.isPending}>
                  Schedule Meeting
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {(meetingsQuery.data || []).map((m) => (
          <Card key={m.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand-700 shrink-0" />
                  <span>{m.title}</span>
                </CardTitle>
                <StatusBadge status={m.status} />
              </div>
              <CardDescription>
                {m.shg?.name} • {formatDateShort(m.scheduledAt)} • {m.venue}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-[13px] text-ink-secondary">
              <p>{m.agenda}</p>
              <p className="mt-3 font-mono text-[12px] text-ink-muted">
                Attendance: {m._count?.attendance || 0} • Resolutions: {m._count?.resolutions || 0} •
                Action Items: {m._count?.actionItems || 0}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
