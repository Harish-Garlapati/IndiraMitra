'use client';

import React, { useMemo, useState } from 'react';
import { Package, ShoppingBag } from 'lucide-react';
import { useBusinesses, useI18n, useOnlineStatus } from '@/hooks';
import { formatCurrencyINR } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/form-controls';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

export function BusinessSection() {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const businessesQuery = useBusinesses();
  const [search, setSearch] = useState('');
  const items = useMemo(() => businessesQuery.data || [], [businessesQuery.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (b) =>
        b.businessName.toLowerCase().includes(q) ||
        b.sector.toLowerCase().includes(q) ||
        (b.products || []).some((p) => p.name.toLowerCase().includes(q)),
    );
  }, [items, search]);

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

      {items.length > 1 && (
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={lang === 'te' ? 'వ్యాపారం లేదా ఉత్పత్తి వెతకండి...' : 'Search business or product...'}
        />
      )}

      {businessesQuery.isLoading ? (
        <LoadingState />
      ) : businessesQuery.isError ? (
        <ErrorState
          isOffline={!online}
          message={(businessesQuery.error as Error)?.message || 'Failed to load business directory'}
          onRetry={() => void businessesQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 text-[14px] font-semibold text-ink-primary">No enterprises registered</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            SHG business units and marketplace products will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((biz) => (
            <Card key={biz.id} className="rounded-2xl shadow-card">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2.5 text-[16px]">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-700">
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <span className="leading-snug">{biz.businessName}</span>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {biz.sector} • {biz.shg?.name}
                    </CardDescription>
                  </div>
                  <StatusBadge status={biz.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface-subtle p-3.5 text-[12px]">
                  <div>
                    <span className="text-[11px] font-medium text-ink-muted">
                      {lang === 'te' ? 'ఆదాయం' : 'Revenue'}
                    </span>
                    <p className="mt-0.5 font-display text-[14px] font-extrabold text-brand-800 tabular-nums sm:text-[15px]">
                      {formatCurrencyINR(biz.pnlSummary?.revenue)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-ink-muted">
                      {lang === 'te' ? 'ఖర్చులు' : 'Expenses'}
                    </span>
                    <p className="mt-0.5 font-display text-[14px] font-extrabold text-rose-700 tabular-nums sm:text-[15px]">
                      {formatCurrencyINR(biz.pnlSummary?.expenses)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-ink-muted">
                      {lang === 'te' ? 'నికర లాభం' : 'Net Profit'}
                    </span>
                    <p className="mt-0.5 font-display text-[14px] font-extrabold text-ink-primary tabular-nums sm:text-[15px]">
                      {formatCurrencyINR(biz.pnlSummary?.netProfit)}
                    </p>
                  </div>
                </div>

                {(biz.products || []).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-muted">
                      {lang === 'te' ? 'ఉత్పత్తుల జాబితా' : 'Enterprise Catalogue'}
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {(biz.products || []).map((prod) => (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/50 p-3 text-[13px]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Package className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink-primary">{prod.name}</p>
                              <p className="truncate font-mono text-[11px] text-ink-muted">
                                {prod.sku} • Stock: {prod.stockQuantity} {prod.unit}
                              </p>
                            </div>
                          </div>
                          <p className="shrink-0 font-mono font-bold text-brand-800 tabular-nums">
                            {formatCurrencyINR(prod.unitPrice)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
