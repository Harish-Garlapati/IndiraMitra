'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Database,
  Globe,
  Lock,
  ShieldAlert,
  Smartphone,
  Users,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';

export default function HomePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

  const openWorkspace = () => {
    if (user?.roles.includes('FIELD_OFFICER') || user?.roles.includes('CRP')) {
      router.push('/field');
    } else {
      router.push('/member');
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <div className="border-b border-amber-200/80 bg-amber-50/75 px-4 py-1.5 text-center text-[11px] font-medium text-amber-900">
        <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        {t('demo.banner')}
      </div>

      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-[13px] font-bold text-white shadow-xs">
              SS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-semibold tracking-tight text-ink-primary">
                  {t('app.name')}
                </span>
                <StatusBadge status="DEMO" label="Prototype v1.0" />
              </div>
              <p className="text-[12px] text-ink-muted">{t('app.subtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
            >
              <Globe className="h-3.5 w-3.5 text-ink-muted" />
              {lang === 'en' ? 'తెలుగు' : 'English'}
            </Button>
            {user ? (
              <>
                <Button size="sm" variant="navy" onClick={openWorkspace}>
                  Open Workspace
                </Button>
                <Button size="sm" variant="ghost" onClick={logout}>
                  {t('common.logout')}
                </Button>
              </>
            ) : (
              <Link href="/login">
                <Button size="sm">Sign In</Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="max-w-3xl">
          <StatusBadge status="DEMO" label="Independent Prototype • Telangana Synthetic Demo Dataset" />
          <h1 className="mt-4 text-[30px] font-semibold leading-tight tracking-tight text-ink-primary sm:text-[36px]">
            SHG Digital Governance, Financial Ledger &amp; Operational Support Platform
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
            SakhiSetu unifies a mobile-first SHG member passbook PWA, an offline-capable field
            officer workspace, and a role- and geography-scoped administrative command centre with
            double-entry savings ledgers, separated principal/interest loan accounting, and
            maker-checker governance controls.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login">
              <Button size="lg">
                Sign In to SakhiSetu
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="http://localhost:4000/api/docs" target="_blank" rel="noreferrer">
              <Button size="lg" variant="outline">
                Swagger OpenAPI Docs
              </Button>
            </a>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-brand-700">
                <Smartphone className="h-5 w-5" />
              </div>
              <CardTitle className="pt-2">1. Member PWA Portal</CardTitle>
              <CardDescription>
                Mobile-first installable app for SHG members, presidents, secretaries, and treasurers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px] text-ink-secondary">
              <ul className="space-y-1.5">
                <li>• Digital savings passbook &amp; verifiable receipts</li>
                <li>• Separated principal &amp; interest EMI schedule</li>
                <li>• Meeting attendance, minutes, resolutions &amp; voting</li>
                <li>• Schemes, business P&amp;L, training &amp; grievances</li>
              </ul>
              <Link
                href="/member"
                className="inline-flex items-center gap-1 pt-1 text-[13px] font-medium text-brand-700 hover:underline"
              >
                Open Member App <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <CardTitle className="pt-2">2. Field Officer Workspace</CardTitle>
              <CardDescription>
                Offline-capable PWA workspace for field officers and Community Resource Persons (CRPs).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px] text-ink-secondary">
              <ul className="space-y-1.5">
                <li>• Assigned villages, SHGs, visits &amp; inspections</li>
                <li>• Offline collection queue with device UUID &amp; timestamp</li>
                <li>• Duplicate protection &amp; conflict resolution queue</li>
                <li>• Never auto-confirms payments prior to verification</li>
              </ul>
              <Link
                href="/field"
                className="inline-flex items-center gap-1 pt-1 text-[13px] font-medium text-brand-700 hover:underline"
              >
                Open Field Workspace <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line-strong bg-surface-muted text-ink-primary">
                <Building2 className="h-5 w-5" />
              </div>
              <CardTitle className="pt-2">3. Admin Command Centre</CardTitle>
              <CardDescription>
                Desktop-first governance suite across State → District → Mandal → Village → SHG → Member.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px] text-ink-secondary">
              <ul className="space-y-1.5">
                <li>• Live database KPIs, charts &amp; MIS CSV exports</li>
                <li>• Maker-checker workflows &amp; reconciliation engine</li>
                <li>• Strict backend RBAC &amp; geographic scope isolation</li>
                <li>• Audit trail &amp; mock SERP/MEPMA/LokOS adapters</li>
              </ul>
              <a
                href={`${adminUrl}/admin`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 pt-1 text-[13px] font-medium text-brand-700 hover:underline"
              >
                Open Admin Console <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 grid gap-5 rounded-xl border border-line bg-surface p-6 shadow-card sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <div>
              <p className="text-[13px] font-semibold text-ink-primary">Ledger-Grade MariaDB Schema</p>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                93 normalized tables, Decimal(14,2), idempotency &amp; append-only adjustments.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <div>
              <p className="text-[13px] font-semibold text-ink-primary">Argon2id + Refresh Rotation</p>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Reuse detection, AES-256-GCM PII encryption &amp; masked bank records.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <div>
              <p className="text-[13px] font-semibold text-ink-primary">Bilingual English + తెలుగు</p>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Noto Sans Telugu &amp; Inter typography across Member, Field, and Admin views.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
