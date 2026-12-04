'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/form-controls';
import type { CreateDistrictInput } from '@/services';

export function AddDistrictModal({
  stateId,
  onSubmit,
  loading,
}: {
  stateId: number;
  onSubmit: (b: CreateDistrictInput) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-3.5 w-3.5" /> Add Demo District
        </Button>
      </DialogTrigger>
      <DialogContent title="Add Demo District">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ stateId, code, name });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <Label required>District Code</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="KHM_DEMO"
              required
            />
          </div>
          <div>
            <Label required>District Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Khammam (Demo)"
              required
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Create District
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
