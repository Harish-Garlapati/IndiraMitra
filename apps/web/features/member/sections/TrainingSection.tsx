'use client';

import React from 'react';
import { Award } from 'lucide-react';
import { useEnrollTraining, useTrainingCourses } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';

export function TrainingSection({ data }: { data: MemberDashboardPayload }) {
  const coursesQuery = useTrainingCourses();
  const enrollMut = useEnrollTraining();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Training & Certification"
        description="Skill modules, progress tracking, assessments, and certificates."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(coursesQuery.data || []).map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-4 w-4 text-brand-700" />
                {c.title}
              </CardTitle>
              <CardDescription>
                {c.code} • {c.durationHours} hours • {c.category}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <p className="text-ink-secondary">{c.description}</p>
              <Button
                size="sm"
                onClick={() => enrollMut.mutate({ courseId: c.id, memberId: data.member.id })}
                loading={enrollMut.isPending}
              >
                Enroll in Course
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Enrollments &amp; Certificates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {data.trainingEnrollments.map((enr) => (
            <div
              key={enr.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3.5 text-[13px]"
            >
              <div>
                <p className="font-semibold text-ink-primary">{enr.course.title}</p>
                <p className="text-[12px] text-ink-muted">Progress: {enr.progressPercent}%</p>
              </div>
              <div className="flex items-center gap-2">
                {enr.certificate && (
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
                    Cert: {enr.certificate.certificateNumber}
                  </span>
                )}
                <StatusBadge status={enr.status} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
