'use client';

import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useBusinesses } from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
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
  TableMoneyCell,
  TableRow,
} from '@/components/ui/data-table';

export function AdminBusinessesView() {
  const { data, isLoading } = useBusinesses();
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Business & Marketplace"
        description="Enterprise profiles, product inventory, sales, expenses, and profit & loss overview."
      />
      {(data || []).map((b) => (
        <Card key={b.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-brand-700" /> {b.businessName}
              </CardTitle>
              <StatusBadge status={b.status} />
            </div>
            <CardDescription>
              {b.sector} • {b.shg?.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface-subtle p-4 text-[13px] sm:grid-cols-3">
              <div>
                <span className="text-ink-muted">Revenue</span>
                <p className="font-mono text-[15px] font-semibold text-emerald-800 tabular-nums">
                  {formatCurrencyINR(b.pnlSummary?.revenue)}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Expenses</span>
                <p className="font-mono text-[15px] font-semibold text-rose-700 tabular-nums">
                  {formatCurrencyINR(b.pnlSummary?.expenses)}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Net Profit</span>
                <p className="font-mono text-[15px] font-semibold text-ink-primary tabular-nums">
                  {formatCurrencyINR(b.pnlSummary?.netProfit)}
                </p>
              </div>
            </div>

            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>SKU</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead align="right">Stock</TableHead>
                    <TableHead align="right">Unit Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(b.products || []).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-[12px] text-ink-muted">{p.sku}</TableCell>
                      <TableCell className="font-semibold">{p.name}</TableCell>
                      <TableCell align="right" className="font-mono tabular-nums">
                        {p.stockQuantity} {p.unit}
                      </TableCell>
                      <TableMoneyCell amount={p.unitPrice} />
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
