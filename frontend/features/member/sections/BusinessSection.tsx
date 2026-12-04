'use client';

import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useBusinesses, useI18n } from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';

export function BusinessSection() {
  const { lang } = useI18n();
  const businessesQuery = useBusinesses();
  const items = businessesQuery.data || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {lang === 'te' ? 'సంఘ వ్యాపారం & మార్కెట్‌ప్లేస్' : 'SHG Business & Marketplace'}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'జీవనోపాధి వ్యాపార ఉత్పత్తులు, స్టాక్ మరియు ఆదాయ వివరాలు.'
            : 'Livelihood enterprise catalogue, stock levels, and net P&L summary.'}
        </p>
      </div>

      {businessesQuery.isLoading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          title="No enterprises registered"
          description="SHG business units and marketplace products will appear here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((biz) => (
            <Card key={biz.id} className="rounded-2xl shadow-xs">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2 text-[15px]">
                      <ShoppingBag className="h-4 w-4 shrink-0 text-brand-700" />
                      <span className="truncate">{biz.businessName}</span>
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {biz.sector} • {biz.shg?.name}
                    </CardDescription>
                  </div>
                  <StatusBadge status={biz.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface-subtle p-3.5 text-[13px] sm:grid-cols-3">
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
                      className="flex items-center justify-between gap-2 rounded-xl border border-line p-3.5 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink-primary">{prod.name}</p>
                        <p className="truncate font-mono text-[11px] text-ink-muted">
                          {prod.sku} • Stock: {prod.stockQuantity} {prod.unit}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono font-semibold tabular-nums">
                        {formatCurrencyINR(prod.unitPrice)}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
