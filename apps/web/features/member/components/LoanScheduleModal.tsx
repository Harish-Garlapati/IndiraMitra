'use client';

import React, { useState } from 'react';
import { useLoanSchedule } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableMoneyCell,
  TableRow,
} from '@/components/ui/data-table';

export function LoanScheduleModal({ loanId, loanNumber }: { loanId: number; loanNumber: string }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useLoanSchedule(loanId, open);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          View Details
        </Button>
      </DialogTrigger>
      <DialogContent title={`EMI Schedule — ${loanNumber}`} className="max-w-2xl">
        {isLoading ? (
          <LoadingState />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>#</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead align="right">Principal</TableHead>
                  <TableHead align="right">Interest</TableHead>
                  <TableHead align="right">Total Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.schedule?.installments || []).map((inst) => (
                  <TableRow key={inst.id}>
                    <TableCell className="font-mono text-[12px]">{inst.installmentNumber}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateShort(inst.dueDate)}</TableCell>
                    <TableMoneyCell amount={inst.principalDue} />
                    <TableMoneyCell amount={inst.interestDue} />
                    <TableMoneyCell amount={inst.totalDue} />
                    <TableCell>
                      <StatusBadge status={inst.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
}
