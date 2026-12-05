'use client';

import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Info, ShieldCheck } from 'lucide-react';
import { useEnrollTraining, useI18n, useOnlineStatus, useTrainingCourses } from '@/hooks';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload, TrainingCourseItem } from '@/services';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type TrainingTab = 'COURSES' | 'ENROLLMENTS';

export function TrainingSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const coursesQuery = useTrainingCourses();
  const enrollMut = useEnrollTraining();
  const [tab, setTab] = useState<TrainingTab>('COURSES');
  const [selectedCourse, setSelectedCourse] = useState<TrainingCourseItem | null>(null);

  const enrolledCourseIds = useMemo(
    () => new Set(data.trainingEnrollments.map((e) => e.course.id)),
    [data.trainingEnrollments],
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[20px] font-extrabold tracking-tight text-ink-primary sm:text-[23px]">
          {lang === 'te' ? 'శిక్షణ & ధృవపత్రాలు' : 'Training & Courses'}
        </h1>
        <p className="mt-0.5 text-[12px] text-ink-secondary">
          {lang === 'te'
            ? 'నైపుణ్య మాడ్యూల్స్, హాజరు మరియు సర్టిఫికెట్ల వివరాలు.'
            : 'Skill modules, progress tracking, assessments, and certificates.'}
        </p>
      </div>

      {/* Segmented Pill Switch */}
      <div
        role="tablist"
        aria-label="Training view tabs"
        className="grid grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-2xs sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'COURSES'}
          onClick={() => setTab('COURSES')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'COURSES'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te'
            ? `కోర్సులు (${(coursesQuery.data || []).length})`
            : `Available (${(coursesQuery.data || []).length})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ENROLLMENTS'}
          onClick={() => setTab('ENROLLMENTS')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'ENROLLMENTS'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te'
            ? `నా కోర్సులు (${data.trainingEnrollments.length})`
            : `My Courses (${data.trainingEnrollments.length})`}
        </button>
      </div>

      {tab === 'COURSES' ? (
        coursesQuery.isLoading ? (
          <LoadingState />
        ) : coursesQuery.isError ? (
          <ErrorState
            isOffline={!online}
            message={(coursesQuery.error as Error)?.message || 'Failed to load training courses'}
            onRetry={() => void coursesQuery.refetch()}
          />
        ) : (
          <div className="grid gap-3.5 md:grid-cols-2">
            {(coursesQuery.data || []).map((c, idx) => {
              const enrolled = enrolledCourseIds.has(c.id);
              const badgeTone =
                idx % 3 === 0
                  ? 'border-saffron-200 bg-saffron-50 text-saffron-700'
                  : idx % 3 === 1
                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                    : 'border-[#d3e4f4] bg-[#eef5fc] text-[#1e5b70]';
              return (
                <Card key={c.id} className="rounded-2xl shadow-card">
                  <CardHeader className="pb-2">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border',
                          badgeTone,
                        )}
                      >
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="font-display text-[15.5px] font-bold leading-snug text-ink-primary">
                          {c.title}
                        </CardTitle>
                        <CardDescription className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
                          <span className="font-mono">{c.code}</span>
                          <span aria-hidden="true">•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {c.durationHours} {lang === 'te' ? 'గంటలు' : 'hours'}
                          </span>
                          <span aria-hidden="true">•</span>
                          <span>{c.category.replace(/_/g, ' ')}</span>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-[13px]">
                    <p className="line-clamp-2 text-ink-secondary">{c.description}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        className="min-h-[44px] flex-1 rounded-full"
                        onClick={() => setSelectedCourse(c)}
                      >
                        <Info className="h-3.5 w-3.5" aria-hidden="true" />
                        {lang === 'te' ? 'వివరాలు' : 'Details'}
                      </Button>
                      <Button
                        className="min-h-[44px] flex-1 rounded-full bg-saffron-500 font-bold text-white hover:bg-saffron-600 disabled:border disabled:border-brand-200 disabled:bg-brand-50 disabled:text-brand-800 disabled:opacity-100"
                        disabled={!online || enrolled}
                        onClick={() => enrollMut.mutate({ courseId: c.id, memberId: data.member.id })}
                        loading={enrollMut.isPending}
                      >
                        {enrolled
                          ? lang === 'te'
                            ? 'చేరారు'
                            : 'Enrolled'
                          : lang === 'te'
                            ? 'ఇప్పుడు చేరండి'
                            : 'Enroll Now'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <Card className="rounded-2xl shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-[15.5px] font-bold">
              <Award className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {lang === 'te' ? 'నా కోర్సులు & సర్టిఫికెట్లు' : 'My Enrollments & Certificates'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.trainingEnrollments.length === 0 ? (
              <div className="py-6 text-center">
                <EmptyLedgerIllustration />
                <p className="mt-2 text-[14px] font-semibold text-ink-primary">
                  {lang === 'te' ? 'ఇంకా ఏ కోర్సులోనూ చేరలేదు' : 'No enrollments yet'}
                </p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  {lang === 'te'
                    ? 'కోర్సు ట్యాబ్ నుండి నచ్చిన శిక్షణలో చేరండి.'
                    : 'Select any course in Available to enroll and earn a certificate.'}
                </p>
              </div>
            ) : (
              data.trainingEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="space-y-2 rounded-2xl border border-line bg-surface-subtle/60 p-3.5 text-[13px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display font-bold text-ink-primary">{enr.course.title}</p>
                    <StatusBadge status={enr.status} />
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-brand-700"
                      style={{ width: `${Math.min(100, Math.max(0, enr.progressPercent))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] text-ink-muted">
                      {lang === 'te' ? 'పురోగతి:' : 'Progress:'} {enr.progressPercent}% •{' '}
                      {enr.course.durationHours}h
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

      {/* SCREEN 26: COURSE DETAILS MODAL */}
      <Dialog open={Boolean(selectedCourse)} onOpenChange={(o) => !o && setSelectedCourse(null)}>
        <DialogContent
          title={selectedCourse?.title || (lang === 'te' ? 'కోర్సు వివరాలు' : 'Course Details')}
          description={
            selectedCourse
              ? `${selectedCourse.code} • ${selectedCourse.category.replace(/_/g, ' ')}`
              : undefined
          }
          className="max-w-md"
        >
          {selectedCourse && (
            <div className="space-y-4 text-[13px]">
              <div className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                    {lang === 'te' ? 'కాలవ్యవధి' : 'Duration'}
                  </p>
                  <p className="mt-0.5 font-display text-[18px] font-extrabold text-ink-primary">
                    {selectedCourse.durationHours} {lang === 'te' ? 'గంటలు' : 'Hours'}
                  </p>
                </div>
                <StatusBadge
                  status={enrolledCourseIds.has(selectedCourse.id) ? 'VERIFIED' : 'ACTIVE'}
                  label={
                    enrolledCourseIds.has(selectedCourse.id)
                      ? lang === 'te'
                        ? 'చేరారు'
                        : 'Enrolled'
                      : selectedCourse.category
                  }
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-line bg-surface-subtle p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {lang === 'te' ? 'కోర్సు వివరణ' : 'Course Overview'}
                </p>
                <p className="leading-relaxed text-ink-secondary">{selectedCourse.description}</p>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[11.5px] text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  {lang === 'te'
                    ? 'కోర్సు పూర్తయిన తర్వాత మీ సంఘ ప్రొఫైల్‌లో సర్టిఫికెట్ వివరాలు నమోదు చేయబడతాయి.'
                    : 'Verified completion certificates are recorded directly on your SHG member training record.'}
                </span>
              </p>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] flex-1 rounded-full"
                  onClick={() => setSelectedCourse(null)}
                >
                  {t('common.close', 'Close')}
                </Button>
                <Button
                  type="button"
                  className="min-h-[44px] flex-1 rounded-full bg-brand-700 hover:bg-brand-600 disabled:border disabled:border-brand-200 disabled:bg-brand-50 disabled:text-brand-800 disabled:opacity-100"
                  disabled={!online || enrolledCourseIds.has(selectedCourse.id)}
                  loading={enrollMut.isPending}
                  onClick={() => {
                    enrollMut.mutate({ courseId: selectedCourse.id, memberId: data.member.id });
                    setSelectedCourse(null);
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {enrolledCourseIds.has(selectedCourse.id)
                    ? lang === 'te'
                      ? 'చేరారు'
                      : 'Already Enrolled'
                    : lang === 'te'
                      ? 'కోర్సులో చేరండి'
                      : 'Enroll Now'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
