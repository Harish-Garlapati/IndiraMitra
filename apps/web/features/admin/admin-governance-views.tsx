'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileSearch, Plug, Plus, RefreshCw, Settings } from 'lucide-react';
import { apiFetch, getAccessToken, getApiBaseUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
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

export function AdminMisView() {
  const { pushToast } = useToast();
  const { data: summary, isLoading } = useQuery({
    queryKey: ['mis-summary'],
    queryFn: () => apiFetch<any>('/reports/summary'),
  });

  const downloadCsv = async (type: string) => {
    const token = getAccessToken();
    const res = await fetch(`${getApiBaseUrl()}/reports/export?type=${type}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sakhisetu-${type}-demo.csv`;
    a.click();
    pushToast({ tone: 'success', title: 'CSV Export Downloaded', description: `sakhisetu-${type}-demo.csv` });
  };

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="MIS & Exportable Reports"
        description="All general MIS exports automatically exclude unmasked personal contact or bank details."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {[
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
        ].map((r) => (
          <Card key={r.type}>
            <CardHeader>
              <CardTitle>{r.title}</CardTitle>
              <CardDescription>{r.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button size="sm" variant="outline" onClick={() => downloadCsv(r.type)}>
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
              {(summary?.districtPerformance || []).map((d: any) => (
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

export function AdminIntegrationsView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-integrations'],
    queryFn: () => apiFetch<any[]>('/integrations'),
  });

  const syncMut = useMutation({
    mutationFn: (code: string) => apiFetch(`/integrations/${code}/sync-sandbox`, { method: 'POST' }),
    onSuccess: (_res, code) => {
      pushToast({
        tone: 'info',
        title: `Sandbox Dry-Run Completed (${code})`,
        description: 'No external live government or banking endpoints were called.',
      });
      qc.invalidateQueries({ queryKey: ['admin-integrations'] });
    },
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="External Integration Adapters (Sandbox Mode)"
        description="Extensible connector interfaces for SERP, MEPMA, LokOS, Stree Nidhi, Banks, UPI, SMS & WhatsApp. Official authorization is required prior to live mode."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(data || []).map((cfg) => (
          <Card key={cfg.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-sky-700" /> {cfg.providerName}
                </CardTitle>
                <StatusBadge status={cfg.adapterMode} />
              </div>
              <CardDescription>
                {cfg.providerCode} • Last Sync: {formatDateShort(cfg.lastSyncAt)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <p className="text-ink-secondary">{cfg.notes}</p>
              {cfg.jobs?.[0] && (
                <div className="rounded-md border border-line bg-surface-subtle p-2.5 font-mono text-[11px] text-ink-secondary">
                  Last Job: {cfg.jobs[0].jobCode} • Processed: {cfg.jobs[0].recordsProcessed} •
                  Failed: {cfg.jobs[0].recordsFailed}
                </div>
              )}
              {hasPermission('integration:manage') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => syncMut.mutate(cfg.providerCode)}
                  loading={syncMut.isPending}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Run Sandbox Dry-Run
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminUsersView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [roleCode, setRoleCode] = useState('DISTRICT_ADMIN');

  const usersQuery = useQuery({ queryKey: ['admin-users'], queryFn: () => apiFetch<any[]>('/users') });
  const rolesQuery = useQuery({ queryKey: ['admin-roles'], queryFn: () => apiFetch<any[]>('/roles') });

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/users', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      setOpen(false);
      setUsername('');
      setFullName('');
      setPassword('');
      pushToast({ tone: 'success', title: 'User Account Created' });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  if (usersQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users, Roles & Geographic Scopes"
        description="Backend RBAC paired with District, Mandal, Village, and SHG scope isolation."
        actions={
          hasPermission('user:manage') && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-3.5 w-3.5" /> Create User
                </Button>
              </DialogTrigger>
              <DialogContent title="Create User Account">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createMut.mutate({ username, fullName, password, roleCode, districtId: 1 });
                  }}
                  className="space-y-4"
                >
                  <div>
                    <Label required>Username</Label>
                    <Input value={username} onChange={(e) => setUsername(e.target.value)} required />
                  </div>
                  <div>
                    <Label required>Full Name</Label>
                    <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                  <div>
                    <Label required>Initial Password (Argon2id hashed)</Label>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={8}
                      required
                    />
                  </div>
                  <div>
                    <Label required>Role</Label>
                    <Select value={roleCode} onChange={(e) => setRoleCode(e.target.value)}>
                      {(rolesQuery.data || []).map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button type="submit" className="w-full" loading={createMut.isPending}>
                    Create Account
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Username</TableHead>
              <TableHead>Full Name</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Geographic Scope</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(usersQuery.data || []).map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-mono text-[12px] font-semibold text-ink-primary">
                  {u.username}
                </TableCell>
                <TableCell>{u.fullName}</TableCell>
                <TableCell className="text-[12px] text-ink-secondary">
                  {(u.userRoles || []).map((ur: any) => ur.role?.code).join(', ')}
                </TableCell>
                <TableCell className="text-[12px] text-ink-secondary">
                  {(u.geographicScopes || [])
                    .map((gs: any) => `${gs.scopeLevel}${gs.district?.name ? ` (${gs.district.name})` : ''}`)
                    .join(', ')}
                </TableCell>
                <TableCell>
                  <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}

export function AdminAuditView() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => apiFetch<any[]>('/audit-logs?limit=100'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Immutable Audit Trail"
        description="Restricted to Audit Admin, Finance Admin, and Super Admin. Tracks actor, action, entity, and request correlation ID."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Timestamp</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Request ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data || []).map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-mono text-[12px] text-ink-secondary whitespace-nowrap">
                  {new Date(a.createdAt).toLocaleString()}
                </TableCell>
                <TableCell className="font-semibold text-ink-primary">{a.actorUsername}</TableCell>
                <TableCell>
                  <StatusBadge status="ACTIVE" label={a.action} />
                </TableCell>
                <TableCell className="font-mono text-[12px] text-ink-secondary">
                  {a.entityType} #{a.entityId}
                </TableCell>
                <TableCell className="font-mono text-[11px] text-ink-muted">{a.requestId}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}

export function AdminSettingsView() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<any[]>('/settings'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="System & Governance Settings"
        description="Platform configuration flags and enforced financial/security rules."
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-brand-700" /> Active Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-[13px]">
          {(data || []).map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-subtle p-3.5"
            >
              <div>
                <p className="font-mono text-[12px] font-semibold text-ink-primary">
                  {s.settingKey}
                </p>
                <p className="mt-0.5 text-ink-secondary">{s.settingValue}</p>
              </div>
              <StatusBadge status="ACTIVE" label={s.category} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
