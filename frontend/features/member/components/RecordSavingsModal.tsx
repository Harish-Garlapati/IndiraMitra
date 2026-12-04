'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useI18n } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import type { SavingsCollectionDto } from '@/services';

export function RecordSavingsModal({
  shgId,
  memberId,
  defaultAmount,
  onSubmit,
  loading,
}: {
  shgId: number;
  memberId: number;
  defaultAmount: string;
  onSubmit: (b: SavingsCollectionDto) => void;
  loading: boolean;
}) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(defaultAmount);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH');
  const [ref, setRef] = useState(() => `SAV-MEM-${Date.now().toString().slice(-6)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="min-h-[40px] rounded-xl">
          <Plus className="h-4 w-4" /> {lang === 'te' ? 'పొదుపు జమ' : 'Add Savings'}
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Record Monthly Savings Deposit"
        description="Generates an immutable ledger transaction and verifiable receipt."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId,
              amount,
              paymentMethod,
              transactionReference: ref,
              collectionDate: new Date().toISOString().slice(0, 10),
              idempotencyKey: `IDEM-SAV-${crypto.randomUUID()}`,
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
            <Label>Payment Method</Label>
            <Select
              className="h-11"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as 'CASH' | 'UPI' | 'BANK_TRANSFER')
              }
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI Reference</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </Select>
          </div>
          <div>
            <Label required>Unique Reference Number</Label>
            <Input className="h-11" value={ref} onChange={(e) => setRef(e.target.value)} required />
          </div>
          <Button type="submit" className="min-h-[48px] w-full rounded-xl" loading={loading}>
            Post to Savings Ledger
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
