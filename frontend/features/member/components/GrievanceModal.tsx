'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useI18n } from '@/hooks';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import type { CreateGrievanceDto } from '@/services';

export function GrievanceModal({
  shgId,
  memberId,
  onSubmit,
  loading,
  triggerLabel,
  triggerClassName,
}: {
  shgId?: number;
  memberId?: number;
  onSubmit: (b: CreateGrievanceDto) => void;
  loading: boolean;
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<CreateGrievanceDto['category']>('SAVINGS_DISCREPANCY');
  const [priority, setPriority] = useState<CreateGrievanceDto['priority']>('MEDIUM');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className={cn('min-h-[46px] rounded-full bg-brand-700 font-bold hover:bg-brand-600', triggerClassName)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{triggerLabel || (lang === 'te' ? 'కొత్త ఫిర్యాదు నమోదు' : 'New Grievance')}</span>
        </Button>
      </DialogTrigger>
      <DialogContent title={lang === 'te' ? 'సహాయ ఫిర్యాదు నమోదు' : 'Submit Grievance Ticket'}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ shgId, memberId, category, priority, subject, description });
            setOpen(false);
            setSubject('');
            setDescription('');
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>{lang === 'te' ? 'వర్గం' : 'Category'}</Label>
              <Select
                className="h-11"
                value={category}
                onChange={(e) => setCategory(e.target.value as CreateGrievanceDto['category'])}
              >
                <option value="SAVINGS_DISCREPANCY">
                  {lang === 'te' ? 'పొదుపు తేడా' : 'Savings Discrepancy'}
                </option>
                <option value="LOAN_DELAY">{lang === 'te' ? 'రుణ ఆలస్యం' : 'Loan Delay'}</option>
                <option value="EMI_DISPUTE">{lang === 'te' ? 'ఈఎంఐ వివాదం' : 'EMI Dispute'}</option>
                <option value="SCHEME_ELIGIBILITY">
                  {lang === 'te' ? 'పథకం అర్హత' : 'Scheme Eligibility'}
                </option>
                <option value="MEETING_GOVERNANCE">
                  {lang === 'te' ? 'సమావేశ నిర్వహణ' : 'Meeting Governance'}
                </option>
              </Select>
            </div>
            <div>
              <Label>{lang === 'te' ? 'ప్రాధాన్యత' : 'Priority'}</Label>
              <Select
                className="h-11"
                value={priority}
                onChange={(e) => setPriority(e.target.value as CreateGrievanceDto['priority'])}
              >
                <option value="LOW">{lang === 'te' ? 'తక్కువ' : 'Low'}</option>
                <option value="MEDIUM">{lang === 'te' ? 'మధ్యస్థం' : 'Medium'}</option>
                <option value="HIGH">{lang === 'te' ? 'అత్యధికం' : 'High'}</option>
              </Select>
            </div>
          </div>
          <div>
            <Label required>{lang === 'te' ? 'విషయం' : 'Subject'}</Label>
            <Input
              className="h-11"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>
          <div>
            <Label required>{lang === 'te' ? 'వివరణ' : 'Description'}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="min-h-[48px] w-full rounded-full bg-brand-700 font-bold hover:bg-brand-600" loading={loading}>
            {lang === 'te' ? 'ఫిర్యాదు సమర్పించండి' : 'Submit Grievance'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
