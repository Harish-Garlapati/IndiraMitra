'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import type { SavingsAccountSummary, SavingsCollectionDto } from '@/services';

export function PostCollectionModal({
  shgId,
  members,
  onSubmit,
  loading,
}: {
  shgId: number;
  members: SavingsAccountSummary[];
  onSubmit: (b: SavingsCollectionDto) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('500.00');
  const [method, setMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH');
  const [ref, setRef] = useState(() => `ADM-SAV-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Add Savings
        </Button>
      </DialogTrigger>
      <DialogContent title="Record Savings Collection">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId: Number(memberId || members[0]?.memberId),
              amount,
              paymentMethod: method,
              transactionReference: ref,
              collectionDate: new Date().toISOString().slice(0, 10),
              idempotencyKey: `IDEM-ADM-SAV-${crypto.randomUUID()}`,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>Member</Label>
            <Select
              value={memberId || String(members[0]?.memberId || '')}
              onChange={(e) => setMemberId(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.memberId} value={m.memberId ?? ''}>
                  {m.member?.fullName} ({m.member?.systemMemberCode})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Amount (INR)</Label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div>
              <Label>Method</Label>
              <Select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'CASH' | 'UPI' | 'BANK_TRANSFER')}
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </Select>
            </div>
          </div>
          <div>
            <Label required>Transaction Reference</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Post Collection
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
