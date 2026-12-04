'use client';

import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useBusinesses } from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function BusinessSection() {
  const businessesQuery = useBusinesses();

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Business & Marketplace"
        description="Livelihood enterprise catalogue, stock levels, and net P&L summary."
      />
      {businessesQuery.isLoading ? (
        <LoadingState />
      ) : (
        (businessesQuery.data || []).map((biz) => (
          <Card key={biz.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-brand-700" />
                    {biz.businessName}
                  </CardTitle>
                  <CardDescription>
                    {biz.sector} • {biz.shg?.name}
                  </CardDescription>
                </div>
                <StatusBadge status={biz.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 rounded-lg border border-line bg-surface-subtle p-4 text-[13px] sm:grid-cols-3">
                <div>
                  <span className="text-ink-muted">Total Revenue</span>
                  <p className="font-mono font-semibold text-emerald-800 tabular-nums">
                    {formatCurrencyINR(biz.pnlSummary?.revenue)}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Total Expenses</span>
                  <p className="font-mono font-semibold text-rose-700 tabular-nums">
                    {formatCurrencyINR(biz.pnlSummary?.expenses)}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Net Profit</span>
                  <p className="font-mono font-semibold text-ink-primary tabular-nums">
                    {formatCurrencyINR(biz.pnlSummary?.netProfit)}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {(biz.products || []).map((prod) => (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between rounded-lg border border-line p-3.5 text-[13px]"
                  >
                    <div>
                      <p className="font-semibold text-ink-primary">{prod.name}</p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {prod.sku} • Stock: {prod.stockQuantity} {prod.unit}
                      </p>
                    </div>
                    <p className="font-mono font-semibold tabular-nums">
                      {formatCurrencyINR(prod.unitPrice)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
