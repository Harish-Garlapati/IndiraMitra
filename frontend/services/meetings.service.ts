import { apiFetch, buildQuery } from '@/lib/api';
import type { CreateMeetingDto, MeetingDetailItem, MeetingItem } from './types';

export const meetingsService = {
  list: (shgId?: number) => apiFetch<MeetingItem[]>(`/meetings${buildQuery({ shgId })}`),

  getById: (id: number) => apiFetch<MeetingDetailItem>(`/meetings/${id}`),

  create: (payload: CreateMeetingDto) =>
    apiFetch<MeetingItem>('/meetings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordAttendance: (
    id: number,
    records: { memberId: number; status: 'PRESENT' | 'ABSENT' | 'EXCUSED' }[],
  ) =>
    apiFetch<{ meetingId: number; recorded: number }>(`/meetings/${id}/attendance`, {
      method: 'POST',
      body: JSON.stringify({ records }),
    }),
};
