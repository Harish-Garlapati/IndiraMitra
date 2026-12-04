'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Check, ClipboardCheck, MessageSquareWarning, ShoppingBag, UserCheck, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import { ConfirmDialog } from '@/components/ui/dialog';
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

export function AdminSchemesView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const schemesQuery = useQuery({ queryKey: ['admin-schemes'], queryFn: () => apiFetch<any[]>('/schemes') });
  const appsQuery = useQuery({ queryKey: ['admin-scheme-apps'], queryFn: () => apiFetch<any[]>('/schemes/applications') });
  const benefitsQuery = useQuery({ queryKey: ['admin-scheme-benefits'], queryFn: () => apiFetch<any[]>('/schemes/benefits') });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiFetch(`/schemes/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks: 'Demo scheme workflow update' }),
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Application Status Updated' });
      qc.invalidateQueries({ queryKey: ['admin-scheme-apps'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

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
                  <CardDescription>{s.department} • {s.code}</CardDescription>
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
                        onClick={() => statusMut.mutate({ id: a.id, status: 'APPROVED_DEMO' })}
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

export function AdminBusinessesView() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-businesses'],
    queryFn: () => apiFetch<any[]>('/businesses'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Business & Marketplace"
        description="Enterprise profiles, product inventory, sales, expenses, and profit & loss overview."
      />
      {(data || []).map((b) => (
        <Card key={b.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-brand-700" /> {b.businessName}
              </CardTitle>
              <StatusBadge status={b.status} />
            </div>
            <CardDescription>{b.sector} • {b.shg?.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface-subtle p-4 text-[13px] sm:grid-cols-3">
              <div>
                <span className="text-ink-muted">Revenue</span>
                <p className="font-mono text-[15px] font-semibold text-emerald-800 tabular-nums">
                  {formatCurrencyINR(b.pnlSummary?.revenue)}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Expenses</span>
                <p className="font-mono text-[15px] font-semibold text-rose-700 tabular-nums">
                  {formatCurrencyINR(b.pnlSummary?.expenses)}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Net Profit</span>
                <p className="font-mono text-[15px] font-semibold text-ink-primary tabular-nums">
                  {formatCurrencyINR(b.pnlSummary?.netProfit)}
                </p>
              </div>
            </div>

            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>SKU</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead align="right">Stock</TableHead>
                    <TableHead align="right">Unit Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(b.products || []).map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-[12px] text-ink-muted">{p.sku}</TableCell>
                      <TableCell className="font-semibold">{p.name}</TableCell>
                      <TableCell align="right" className="font-mono tabular-nums">
                        {p.stockQuantity} {p.unit}
                      </TableCell>
                      <TableMoneyCell amount={p.unitPrice} />
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function AdminTrainingView() {
  const { data: courses, isLoading } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => apiFetch<any[]>('/training/courses'),
  });
  const { data: enrollments } = useQuery({
    queryKey: ['admin-enrollments'],
    queryFn: () => apiFetch<any[]>('/training/enrollments'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training & Certification"
        description="Curriculum catalogue, batch schedules, enrollment progress, and issued certificates."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(courses || []).map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-4 w-4 text-brand-700" /> {c.title}
              </CardTitle>
              <CardDescription>
                {c.code} • {c.durationHours}h • {c._count?.enrollments || 0} enrolled
              </CardDescription>
            </CardHeader>
            <CardContent className="text-[13px] text-ink-secondary">{c.description}</CardContent>
          </Card>
        ))}
      </div>

      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Member</TableHead>
              <TableHead>Course</TableHead>
              <TableHead align="right">Progress</TableHead>
              <TableHead>Certificate</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(enrollments || []).map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-semibold">{e.member?.fullName}</TableCell>
                <TableCell>{e.course?.title}</TableCell>
                <TableCell align="right" className="font-mono tabular-nums">
                  {e.progressPercent}%
                </TableCell>
                <TableCell className="font-mono text-[12px] text-ink-muted">
                  {e.certificate?.certificateNumber || '—'}
                </TableCell>
                <TableCell>
                  <StatusBadge status={e.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}

export function AdminFieldStaffView() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-field-dash'],
    queryFn: () => apiFetch<any>('/field-operations/dashboard'),
  });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Field Staff, Assignments & HRMS"
        description="Field officers and Community Resource Persons assigned across districts, villages, and SHGs."
      />
      {(data?.officers || []).map((fo: any) => (
        <Card key={fo.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-brand-700" />
              {fo.user?.fullName}{' '}
              <span className="font-mono text-[12px] font-normal text-ink-muted">
                ({fo.employeeCode})
              </span>
            </CardTitle>
            <CardDescription>
              {fo.cadre} • {fo.district?.name} / {fo.mandal?.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] text-ink-secondary">
            <p>
              <strong>Assigned SHGs:</strong>{' '}
              {(fo.assignments || []).map((a: any) => a.shg?.name).join(', ')}
            </p>
            <p>
              Visits Logged: <strong className="text-ink-primary">{fo.visits?.length || 0}</strong> •
              Pending Tasks:{' '}
              <strong className="text-ink-primary">
                {(fo.tasks || []).filter((t: any) => t.status === 'PENDING').length}
              </strong>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function AdminInspectionsView() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-field-insp'],
    queryFn: () => apiFetch<any>('/field-operations/dashboard'),
  });
  if (isLoading) return <LoadingState />;
  const inspections = (data?.officers || []).flatMap((o: any) => o.inspections || []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Inspections & Quality Audits"
        description="Field inspection audit scores, register checks, and risk classifications."
      />
      {inspections.length === 0 ? (
        <EmptyState title="No inspections recorded" description="Field inspections will appear here once submitted." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {inspections.map((ins: any) => (
            <Card key={ins.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-brand-700" /> {ins.shg?.name}
                  </CardTitle>
                  <StatusBadge status={ins.riskLevel} label={`Risk: ${ins.riskLevel}`} />
                </div>
                <CardDescription>
                  {formatDateShort(ins.inspectionDate)} • Score: {ins.score}/100
                </CardDescription>
              </CardHeader>
              <CardContent className="text-[13px] text-ink-secondary">{ins.findings}</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminGrievancesView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-grievances'],
    queryFn: () => apiFetch<any[]>('/grievances'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status, remarks }: { id: number; status: string; remarks: string }) =>
      apiFetch(`/grievances/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks }),
      }),
    onSuccess: (_d, vars) => {
      pushToast({ tone: 'success', title: `Ticket marked ${vars.status}` });
      qc.invalidateQueries({ queryKey: ['admin-grievances'] });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Grievance Management Desk"
        description="Ticket triage, officer assignment, escalation, and complete resolution history."
      />
      <div className="space-y-3">
        {(data || []).map((g) => (
          <Card key={g.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <MessageSquareWarning className="h-4 w-4 text-amber-700" />
                  <span className="font-mono text-[13px]">{g.ticketNumber}</span>
                  <span>— {g.subject}</span>
                </CardTitle>
                <div className="flex gap-1.5">
                  <StatusBadge status={g.priority} />
                  <StatusBadge status={g.status} />
                </div>
              </div>
              <CardDescription>
                {g.category.replace(/_/g, ' ')} • {g.shg?.name || 'General'} •{' '}
                {g.member?.fullName || ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <p className="text-ink-secondary">{g.description}</p>
              {hasPermission('grievance:resolve') && !['RESOLVED', 'CLOSED'].includes(g.status) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    loading={statusMut.isPending}
                    onClick={() =>
                      statusMut.mutate({
                        id: g.id,
                        status: 'IN_PROGRESS',
                        remarks: 'Taken up for inquiry',
                      })
                    }
                  >
                    Mark In Progress
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={statusMut.isPending}
                    onClick={() =>
                      statusMut.mutate({
                        id: g.id,
                        status: 'ESCALATED',
                        remarks: 'Escalated to District Admin',
                      })
                    }
                  >
                    Escalate
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    loading={statusMut.isPending}
                    onClick={() =>
                      statusMut.mutate({
                        id: g.id,
                        status: 'RESOLVED',
                        remarks: 'Resolved and communicated to member',
                      })
                    }
                  >
                    Resolve Ticket
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminApprovalsView() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const [rejectId, setRejectId] = useState<number | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['admin-approvals'],
    queryFn: () => apiFetch<any[]>('/approvals'),
  });

  const actMut = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'APPROVE' | 'REJECT' }) =>
      apiFetch(`/approvals/${id}/act`, {
        method: 'POST',
        body: JSON.stringify({ action, reason: `Checker action: ${action}` }),
      }),
    onSuccess: (_d, vars) => {
      pushToast({ tone: 'success', title: `Request ${vars.action}D` });
      qc.invalidateQueries({ queryKey: ['admin-approvals'] });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Segregation Enforcement', description: e.message }),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Maker-Checker Approvals Queue"
        description="Strict segregation enforced server-side: makers cannot approve their own restricted submissions."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Workflow</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Maker</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data || []).map((req) => (
              <TableRow key={req.id}>
                <TableCell className="font-semibold text-ink-primary">
                  {req.workflow?.name}
                </TableCell>
                <TableCell>
                  <span className="font-mono text-[12px]">
                    {req.entityType} #{req.entityId}
                  </span>
                </TableCell>
                <TableCell>
                  <p>{req.maker?.fullName}</p>
                  <p className="font-mono text-[11px] text-ink-muted">{req.maker?.username}</p>
                </TableCell>
                <TableCell className="text-ink-secondary">
                  {formatDateShort(req.createdAt)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={req.status} />
                </TableCell>
                <TableCell align="right">
                  {hasPermission('approval:act') && req.status === 'PENDING' ? (
                    <div className="inline-flex gap-1.5">
                      <Button
                        size="sm"
                        variant="success"
                        loading={actMut.isPending}
                        onClick={() => actMut.mutate({ id: req.id, action: 'APPROVE' })}
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setRejectId(req.id)}
                      >
                        <X className="h-3.5 w-3.5" /> Reject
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

      <ConfirmDialog
        open={Boolean(rejectId)}
        onOpenChange={(open) => !open && setRejectId(null)}
        title="Reject Approval Request"
        description="Confirming rejection updates the underlying entity and writes a permanent checker audit record."
        confirmLabel="Reject Request"
        onConfirm={() => {
          if (rejectId) actMut.mutate({ id: rejectId, action: 'REJECT' });
        }}
      />
    </div>
  );
}
