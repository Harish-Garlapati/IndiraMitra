import { apiFetch, buildQuery } from '@/lib/api';
import type { TrainingCourseItem, TrainingEnrollmentItem } from './types';

export const trainingService = {
  listCourses: () => apiFetch<TrainingCourseItem[]>('/training/courses'),

  listEnrollments: (memberId?: number) =>
    apiFetch<TrainingEnrollmentItem[]>(`/training/enrollments${buildQuery({ memberId })}`),

  enroll: (payload: { courseId: number; memberId?: number }) =>
    apiFetch<TrainingEnrollmentItem>('/training/enroll', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitAssessment: (payload: { enrollmentId: number; score: number }) =>
    apiFetch<{ assessment: unknown; certificate?: unknown }>('/training/assessments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
