'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useI18n } from '@/hooks';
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
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('500.00');
  const [method, setMethod] = useState<'UPI' | 'BANK_TRANSFER' | 'CASH'>('UPI');
  const [ref, setRef] = useState(() => `UPI-REF-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="min-h-[40px] rounded-xl">
          <Plus className="h-4 w-4" /> {lang === 'te' ? 'చెల్లింపు నమోదు' : 'Record Payment'}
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
            <Input
              className="h-11"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Method</Label>
            <Select
              className="h-11"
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
            <Input className="h-11" value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="min-h-[48px] w-full rounded-xl" loading={loading}>
            Submit Payment Record
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
