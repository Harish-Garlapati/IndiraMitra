'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useDistricts, useMandals } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import type { CreateShgDto } from '@/services';

export function RegisterShgModal({
  onSubmit,
  loading,
}: {
  onSubmit: (b: CreateShgDto) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [groupCode, setGroupCode] = useState(`SHG-TS-${Date.now().toString().slice(-4)}`);
  const [classification, setClassification] = useState<'RURAL' | 'URBAN'>('RURAL');
  const [target, setTarget] = useState('500.00');
  const [districtId, setDistrictId] = useState('1');
  const [mandalId, setMandalId] = useState('1');

  const { data: districts } = useDistricts();
  const { data: mandals } = useMandals(districtId);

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
              meetingFrequency: 'MONTHLY',
              meetingDayOfMonth: 10,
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
              <Select
                value={classification}
                onChange={(e) => setClassification(e.target.value as 'RURAL' | 'URBAN')}
              >
                <option value="RURAL">Rural</option>
                <option value="URBAN">Urban</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>District</Label>
              <Select value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
                {(districts || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Mandal</Label>
              <Select value={mandalId} onChange={(e) => setMandalId(e.target.value)}>
                {(mandals || []).map((m) => (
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
