'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useI18n } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form-controls';
import type { LoanApplicationRequestDto } from '@/services';

export function LoanRequestModal({
  shgId,
  memberId,
  onSubmit,
  loading,
}: {
  shgId: number;
  memberId: number;
  onSubmit: (b: LoanApplicationRequestDto) => void;
  loading: boolean;
}) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [lenderCategory, setLenderCategory] = useState<
    'INTERNAL_SHG' | 'BANK_LINKED' | 'STREE_NIDHI'
  >('STREE_NIDHI');
  const [lenderName, setLenderName] = useState('Stree Nidhi Credit Co-op (Demo Record)');
  const [purpose, setPurpose] = useState('');
  const [principal, setPrincipal] = useState('25000.00');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [resRef, setResRef] = useState(`RES-SHG-${Date.now().toString().slice(-4)}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="min-h-[42px] rounded-xl">
          <Plus className="h-4 w-4" /> {lang === 'te' ? 'రుణ దరఖాస్తు' : 'Apply for Loan'}
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Submit SHG / Partner Loan Request"
        description="Requires SHG group resolution reference and authorized loan officer review."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              shgId,
              memberId,
              lenderCategory,
              lenderName,
              purpose,
              requestedPrincipal: principal,
              annualInterestRate: '12.00',
              tenureMonths: Number(tenureMonths),
              groupResolutionRef: resRef,
              resolutionDate: new Date().toISOString().slice(0, 10),
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label>Lender Category</Label>
            <Select
              className="h-11"
              value={lenderCategory}
              onChange={(e) =>
                setLenderCategory(
                  e.target.value as 'INTERNAL_SHG' | 'BANK_LINKED' | 'STREE_NIDHI',
                )
              }
            >
              <option value="INTERNAL_SHG">Internal SHG Corpus</option>
              <option value="BANK_LINKED">Bank Linkage</option>
              <option value="STREE_NIDHI">Stree Nidhi Record</option>
            </Select>
          </div>
          <div>
            <Label required>Lender Name</Label>
            <Input
              className="h-11"
              value={lenderName}
              onChange={(e) => setLenderName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label required>Livelihood Purpose</Label>
            <Input
              className="h-11"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Tailoring machine"
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label required>Requested Principal (INR)</Label>
              <Input
                className="h-11"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                required
              />
            </div>
            <div>
              <Label required>Tenure (Months)</Label>
              <Input
                className="h-11"
                type="number"
                value={tenureMonths}
                onChange={(e) => setTenureMonths(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <Label required>SHG Group Resolution Ref</Label>
            <Input
              className="h-11"
              value={resRef}
              onChange={(e) => setResRef(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="min-h-[48px] w-full rounded-xl" loading={loading}>
            Submit Application
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
