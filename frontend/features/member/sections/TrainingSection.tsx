'use client';

import React, { useMemo, useState } from 'react';
import { Award, BookOpen, Clock } from 'lucide-react';
import { useEnrollTraining, useI18n, useOnlineStatus, useTrainingCourses } from '@/hooks';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type TrainingTab = 'COURSES' | 'ENROLLMENTS';

export function TrainingSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const coursesQuery = useTrainingCourses();
  const enrollMut = useEnrollTraining();
  const [tab, setTab] = useState<TrainingTab>('COURSES');

  const enrolledCourseIds = useMemo(
    () => new Set(data.trainingEnrollments.map((e) => e.course.id)),
    [data.trainingEnrollments],
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {lang === 'te' ? 'శిక్షణ & ధృవపత్రాలు' : 'Training & Certification'}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'నైపుణ్య మాడ్యూల్స్, హాజరు మరియు సర్టిఫికెట్ల వివరాలు.'
            : 'Skill modules, progress tracking, assessments, and certificates.'}
        </p>
      </div>

      {/* Segmented Pill Switch */}
      <div
        role="tablist"
        aria-label="Training view tabs"
        className="grid grid-cols-2 rounded-full border border-brand-200 bg-brand-50/70 p-1 sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'COURSES'}
          onClick={() => setTab('COURSES')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'COURSES' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te'
            ? `కోర్సులు (${(coursesQuery.data || []).length})`
            : `Courses (${(coursesQuery.data || []).length})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ENROLLMENTS'}
          onClick={() => setTab('ENROLLMENTS')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'ENROLLMENTS' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te'
            ? `నా సర్టిఫికెట్లు (${data.trainingEnrollments.length})`
            : `Enrolled (${data.trainingEnrollments.length})`}
        </button>
      </div>

      {tab === 'COURSES' ? (
        coursesQuery.isLoading ? (
          <LoadingState />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(coursesQuery.data || []).map((c) => {
              const enrolled = enrolledCourseIds.has(c.id);
              return (
                <Card key={c.id} className="rounded-2xl shadow-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-[15px]">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <span>{c.title}</span>
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 pt-0.5">
                      <span className="font-mono">{c.code}</span> •{' '}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.durationHours} hours
                      </span>{' '}
                      • {c.category}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-[13px]">
                    <p className="text-ink-secondary">{c.description}</p>
                    <Button
                      size="sm"
                      className="min-h-[44px] w-full rounded-xl sm:w-auto"
                      disabled={!online || enrolled}
                      onClick={() => enrollMut.mutate({ courseId: c.id, memberId: data.member.id })}
                      loading={enrollMut.isPending}
                    >
                      {enrolled
                        ? lang === 'te'
                          ? 'చేరారు'
                          : 'Already Enrolled'
                        : lang === 'te'
                          ? 'కోర్సులో చేరండి'
                          : 'Enroll in Course'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <Card className="rounded-2xl shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <Award className="h-4 w-4 text-brand-700" aria-hidden="true" />
              My Enrollments &amp; Certificates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.trainingEnrollments.length === 0 ? (
              <div className="py-6 text-center">
                <EmptyLedgerIllustration />
                <p className="mt-2 text-[14px] font-semibold text-ink-primary">
                  No enrollments yet
                </p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Select any course in the Courses tab to enroll and earn a completion certificate.
                </p>
              </div>
            ) : (
              data.trainingEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="space-y-2 rounded-xl border border-line bg-surface-subtle/60 p-3.5 text-[13px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-ink-primary">{enr.course.title}</p>
                    <StatusBadge status={enr.status} />
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-brand-700"
                      style={{ width: `${Math.min(100, Math.max(0, enr.progressPercent))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] text-ink-muted">
                      Progress: {enr.progressPercent}% • {enr.course.durationHours}h
                    </span>
                    {enr.certificate && (
                      <span className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand-800">
                        Cert: {enr.certificate.certificateNumber}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
