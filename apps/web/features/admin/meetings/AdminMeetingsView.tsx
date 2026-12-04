'use client';

import React, { useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { useCreateMeeting, useMeetings } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';

export function AdminMeetingsView() {
  const [open, setOpen] = useState(false);
  const [shgId, setShgId] = useState('1');
  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('Gram Panchayat Bhavan');
  const [agenda, setAgenda] = useState('Monthly savings tally, loan resolution & training update');

  const meetingsQuery = useMeetings();
  const createMut = useCreateMeeting();

  if (meetingsQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Meetings & Governance"
        description="Schedules, attendance counts, minutes, and group resolutions."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> Schedule Meeting
              </Button>
            </DialogTrigger>
            <DialogContent title="Schedule SHG Meeting">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createMut.mutate(
                    {
                      shgId: Number(shgId),
                      title,
                      meetingType: 'REGULAR_MONTHLY',
                      scheduledAt: new Date(Date.now() + 86400_000 * 3).toISOString(),
                      venue,
                      agenda,
                    },
                    { onSuccess: () => setOpen(false) },
                  );
                }}
                className="space-y-4"
              >
                <div>
                  <Label required>SHG ID</Label>
                  <Input value={shgId} onChange={(e) => setShgId(e.target.value)} required />
                </div>
                <div>
                  <Label required>Meeting Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div>
                  <Label required>Venue</Label>
                  <Input value={venue} onChange={(e) => setVenue(e.target.value)} required />
                </div>
                <div>
                  <Label required>Agenda</Label>
                  <Textarea value={agenda} onChange={(e) => setAgenda(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full" loading={createMut.isPending}>
                  Schedule Meeting
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {(meetingsQuery.data || []).map((m) => (
          <Card key={m.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand-700 shrink-0" />
                  <span>{m.title}</span>
                </CardTitle>
                <StatusBadge status={m.status} />
              </div>
              <CardDescription>
                {m.shg?.name} • {formatDateShort(m.scheduledAt)} • {m.venue}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-[13px] text-ink-secondary">
              <p>{m.agenda}</p>
              <p className="mt-3 font-mono text-[12px] text-ink-muted">
                Attendance: {m._count?.attendance || 0} • Resolutions: {m._count?.resolutions || 0} •
                Action Items: {m._count?.actionItems || 0}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
