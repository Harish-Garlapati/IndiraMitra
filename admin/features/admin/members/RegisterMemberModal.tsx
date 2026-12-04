'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useShgs } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import type { CreateMemberDto } from '@/services';

export function RegisterMemberModal({
  onSubmit,
  loading,
}: {
  onSubmit: (b: CreateMemberDto) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [shgId, setShgId] = useState('1');
  const [fullName, setFullName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [phone, setPhone] = useState('9000012345');
  const [designation, setDesignation] = useState<'MEMBER' | 'PRESIDENT' | 'SECRETARY' | 'TREASURER'>('MEMBER');
  const { data: shgs } = useShgs({ limit: 30 });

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
              {(shgs?.items || []).map((s) => (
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
              <Select
                value={designation}
                onChange={(e) =>
                  setDesignation(e.target.value as 'MEMBER' | 'PRESIDENT' | 'SECRETARY' | 'TREASURER')
                }
              >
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
