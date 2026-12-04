'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import type { CreateGrievanceDto } from '@/services';

export function GrievanceModal({
  shgId,
  memberId,
  onSubmit,
  loading,
}: {
  shgId?: number;
  memberId?: number;
  onSubmit: (b: CreateGrievanceDto) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<CreateGrievanceDto['category']>('SAVINGS_DISCREPANCY');
  const [priority, setPriority] = useState<CreateGrievanceDto['priority']>('MEDIUM');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Raise Ticket
        </Button>
      </DialogTrigger>
      <DialogContent title="Submit Grievance Ticket">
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as CreateGrievanceDto['category'])}
              >
                <option value="SAVINGS_DISCREPANCY">Savings Discrepancy</option>
                <option value="LOAN_DELAY">Loan Delay</option>
                <option value="EMI_DISPUTE">EMI Dispute</option>
                <option value="SCHEME_ELIGIBILITY">Scheme Eligibility</option>
                <option value="MEETING_GOVERNANCE">Meeting Governance</option>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as CreateGrievanceDto['priority'])}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </Select>
            </div>
          </div>
          <div>
            <Label required>Subject</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div>
            <Label required>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Submit Grievance
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
