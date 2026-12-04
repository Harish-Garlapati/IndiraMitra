'use client';

import React from 'react';
import { Award } from 'lucide-react';
import { useEnrollTraining, useI18n, useOnlineStatus, useTrainingCourses } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';

export function TrainingSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const coursesQuery = useTrainingCourses();
  const enrollMut = useEnrollTraining();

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

      {coursesQuery.isLoading ? (
        <LoadingState />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(coursesQuery.data || []).map((c) => (
            <Card key={c.id} className="rounded-2xl shadow-xs">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[15px]">
                  <Award className="h-4 w-4 shrink-0 text-brand-700" />
                  <span>{c.title}</span>
                </CardTitle>
                <CardDescription>
                  {c.code} • {c.durationHours} hours • {c.category}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px]">
                <p className="text-ink-secondary">{c.description}</p>
                <Button
                  size="sm"
                  className="min-h-[44px] w-full rounded-xl sm:w-auto"
                  disabled={!online}
                  onClick={() => enrollMut.mutate({ courseId: c.id, memberId: data.member.id })}
                  loading={enrollMut.isPending}
                >
                  {lang === 'te' ? 'కోర్సులో చేరండి' : 'Enroll in Course'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="rounded-2xl shadow-xs">
        <CardHeader>
          <CardTitle className="text-[15px]">My Enrollments &amp; Certificates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {data.trainingEnrollments.length === 0 ? (
            <EmptyState
              title="No enrollments yet"
              description="Select any course above to enroll and earn a completion certificate."
            />
          ) : (
            data.trainingEnrollments.map((enr) => (
              <div
                key={enr.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/60 p-3.5 text-[13px]"
              >
                <div>
                  <p className="font-semibold text-ink-primary">{enr.course.title}</p>
                  <p className="text-[12px] text-ink-muted">Progress: {enr.progressPercent}%</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {enr.certificate && (
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
                      Cert: {enr.certificate.certificateNumber}
                    </span>
                  )}
                  <StatusBadge status={enr.status} />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
