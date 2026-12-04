'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth, useCreateUser, useRoles, useUsers } from '@/hooks';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/data-table';

export function AdminUsersView() {
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [roleCode, setRoleCode] = useState('DISTRICT_ADMIN');

  const usersQuery = useUsers();
  const rolesQuery = useRoles();
  const createMut = useCreateUser();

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
                    createMut.mutate(
                      { username, fullName, password, roleCode, districtId: 1 },
                      {
                        onSuccess: () => {
                          setOpen(false);
                          setUsername('');
                          setFullName('');
                          setPassword('');
                        },
                      },
                    );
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
                  {(u.userRoles || []).map((ur) => ur.role?.code).join(', ')}
                </TableCell>
                <TableCell className="text-[12px] text-ink-secondary">
                  {(u.geographicScopes || [])
                    .map((gs) => `${gs.scopeLevel}${gs.district?.name ? ` (${gs.district.name})` : ''}`)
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
