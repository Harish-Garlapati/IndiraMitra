'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import type { CreatePaymentDto } from '@/services';

export function RecordPaymentModal({
  shgId,
  memberId,
  onSubmit,
  loading,
}: {
  shgId: number;
  memberId: number;
  onSubmit: (b: CreatePaymentDto) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('500.00');
  const [method, setMethod] = useState<'UPI' | 'BANK_TRANSFER' | 'CASH'>('UPI');
  const [ref, setRef] = useState(() => `UPI-REF-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Record Payment
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Record Payment Reference"
        description="UPI and Bank transfers remain Pending Confirmation until verified via provider callback or reconciliation."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId,
              purposeType: 'SAVINGS',
              amount,
              paymentMethod: method,
              paymentReference: ref,
              providerName: 'SANDBOX_UPI',
              idempotencyKey: `IDEM-PAY-${crypto.randomUUID()}`,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>Amount (INR)</Label>
            <Input value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div>
            <Label>Method</Label>
            <Select
              value={method}
              onChange={(e) => setMethod(e.target.value as 'UPI' | 'BANK_TRANSFER' | 'CASH')}
            >
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CASH">Cash</option>
            </Select>
          </div>
          <div>
            <Label required>Reference / RRN / UTR</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Submit Payment Record
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
