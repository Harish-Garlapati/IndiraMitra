'use client';

import React from 'react';
import { Award } from 'lucide-react';
import { useTrainingCourses, useTrainingEnrollments } from '@/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/data-table';

export function AdminTrainingView() {
  const { data: courses, isLoading } = useTrainingCourses();
  const { data: enrollments } = useTrainingEnrollments();
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training & Certification"
        description="Curriculum catalogue, batch schedules, enrollment progress, and issued certificates."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(courses || []).map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-4 w-4 text-brand-700" /> {c.title}
              </CardTitle>
              <CardDescription>
                {c.code} • {c.durationHours}h • {c._count?.enrollments || 0} enrolled
              </CardDescription>
            </CardHeader>
            <CardContent className="text-[13px] text-ink-secondary">{c.description}</CardContent>
          </Card>
        ))}
      </div>

      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Member</TableHead>
              <TableHead>Course</TableHead>
              <TableHead align="right">Progress</TableHead>
              <TableHead>Certificate</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(enrollments || []).map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-semibold">{e.member?.fullName}</TableCell>
                <TableCell>{e.course?.title}</TableCell>
                <TableCell align="right" className="font-mono tabular-nums">
                  {e.progressPercent}%
                </TableCell>
                <TableCell className="font-mono text-[12px] text-ink-muted">
                  {e.certificate?.certificateNumber || '—'}
                </TableCell>
                <TableCell>
                  <StatusBadge status={e.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
