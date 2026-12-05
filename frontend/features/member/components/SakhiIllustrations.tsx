import React from 'react';
import { cn } from '@/lib/utils';

export type SakhiLogoVariant = 'light' | 'dark' | 'mono' | 'light-bg' | 'dark-bg';

export function SakhiLogoMark({
  className,
  variant = 'light',
}: {
  className?: string;
  variant?: SakhiLogoVariant;
}) {
  const isDark = variant === 'dark' || variant === 'dark-bg';
  const isMono = variant === 'mono';

  const forest = isDark ? '#FFFFFF' : isMono ? '#263B33' : '#075B46';
  const emerald = isDark ? '#DCECE3' : isMono ? '#263B33' : '#10A981';
  const saffron = isMono ? '#263B33' : '#D99A38';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-10 w-10 shrink-0', className)}
    >
      {/* Sakhi: Two Companion Arcs Rising Together */}
      <path d="M12 45C12 30 21.2 18.5 32 18.5" stroke={forest} strokeWidth="5.2" strokeLinecap="round" />
      <path d="M52 45C52 30 42.8 18.5 32 18.5" stroke={emerald} strokeWidth="5.2" strokeLinecap="round" />
      {/* Setu: Shared Bridge Span */}
      <path
        d="M17.5 41.5C22.4 35.2 27.3 32 32 32C36.7 32 41.6 35.2 46.5 41.5"
        stroke={forest}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      {/* Warm Saffron Ground & Sun Keystone */}
      <path d="M9 50.5C24 55.5 40 55.5 55 50.5" stroke={saffron} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="32" cy="12.8" r="4.6" fill={saffron} />
      <circle cx="21" cy="45.8" r="2.7" fill={saffron} />
      <circle cx="43" cy="45.8" r="2.7" fill={saffron} />
    </svg>
  );
}

export function RuralSunriseIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('w-full', className)}
    >
      <defs>
        <linearGradient id="sakhiSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EEF5F1" />
          <stop offset="100%" stopColor="#DCECE3" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <rect width="360" height="112" rx="18" fill="url(#sakhiSkyGrad)" />
      <circle cx="294" cy="34" r="21" fill="#F9EBD0" />
      <circle cx="294" cy="34" r="13" fill="#D99A38" fillOpacity="0.92" />
      <path d="M0 90C70 58 148 62 218 80C270 93 316 72 360 78V112H0V90Z" fill="#B8D7C5" fillOpacity="0.6" />
      <path d="M0 97C92 75 184 93 274 75C312 67 338 73 360 81V112H0V97Z" fill="#10A981" fillOpacity="0.3" />
      <rect x="44" y="65" width="5" height="22" rx="2" fill="#075B46" />
      <circle cx="46.5" cy="57" r="12.5" fill="#075B46" />
      <rect x="66" y="72" width="4" height="16" rx="2" fill="#0A7358" />
      <circle cx="68" cy="66" r="9" fill="#10A981" />
      <path d="M126 66L152 46L178 66V92H126V66Z" fill="#FFFFFF" stroke="#075B46" strokeWidth="2" />
      <path d="M120 68L152 42L184 68" stroke="#D99A38" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="146" y="74" width="12" height="18" rx="2" fill="#075B46" />
      <rect x="242" y="67" width="5" height="22" rx="2" fill="#075B46" />
      <circle cx="244.5" cy="58" r="12" fill="#0A7358" />
      <circle cx="96" cy="32" r="2.5" fill="#10A981" fillOpacity="0.55" />
      <circle cx="204" cy="27" r="2" fill="#D99A38" fillOpacity="0.7" />
    </svg>
  );
}

export function SavingsJarIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-16 w-16 shrink-0', className)}
    >
      <circle cx="44" cy="46" r="38" fill="rgba(255,255,255,0.12)" />
      {/* Sprouting Growth Leaf */}
      <path d="M44 31V18" stroke="#DCECE3" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M44 23C36 22 31 16 32 10C39 10 44 15 44 23Z" fill="#10A981" stroke="#DCECE3" strokeWidth="1.3" />
      <path d="M44 25C51 24 57 18 56 12C49 12 44 17 44 25Z" fill="#DCECE3" />
      {/* Savings Jar Body */}
      <rect x="27" y="34" width="34" height="39" rx="12" fill="rgba(255,255,255,0.18)" stroke="#DCECE3" strokeWidth="2" />
      <rect x="33" y="29" width="22" height="6" rx="3" fill="#D99A38" />
      {/* Gold Coins Stacked Inside */}
      <ellipse cx="44" cy="64" rx="11" ry="4" fill="#B87D22" />
      <ellipse cx="44" cy="59" rx="11" ry="4" fill="#D99A38" />
      <ellipse cx="44" cy="54" rx="11" ry="4" fill="#E8B968" />
      <ellipse cx="44" cy="49" rx="11" ry="4" fill="#F5D393" />
      <circle cx="44" cy="49" r="2" fill="#075B46" fillOpacity="0.65" />
    </svg>
  );
}

export const PiggyBankIllustration = SavingsJarIllustration;

export function GoldCoinsIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-14 w-14 shrink-0', className)}
    >
      <circle cx="40" cy="40" r="34" fill="rgba(255,255,255,0.14)" />
      <ellipse cx="30" cy="55" rx="12" ry="4.5" fill="#B87D22" />
      <ellipse cx="30" cy="50" rx="12" ry="4.5" fill="#D99A38" />
      <ellipse cx="30" cy="45" rx="12" ry="4.5" fill="#F5D393" />
      <ellipse cx="49" cy="56" rx="13" ry="4.5" fill="#8A5A10" />
      <ellipse cx="49" cy="51" rx="13" ry="4.5" fill="#B87D22" />
      <ellipse cx="49" cy="46" rx="13" ry="4.5" fill="#D99A38" />
      <ellipse cx="49" cy="41" rx="13" ry="4.5" fill="#E8B968" />
      <ellipse cx="49" cy="36" rx="13" ry="4.5" fill="#F9EBD0" />
      <path d="M46.5 34.8H51.5M46.5 36.2H51.5M49 34.8C50 34.8 50.3 36.6 48 37L51 39.2" stroke="#8A5A10" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

export function NoLoansIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 144 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto h-28 w-32', className)}
    >
      <circle cx="72" cy="60" r="52" fill="#DCECE3" fillOpacity="0.62" />
      <path d="M26 78C20 68 24 56 32 52C34 62 32 72 26 78Z" fill="#10A981" fillOpacity="0.45" />
      <path d="M118 76C124 66 120 54 112 50C110 60 112 70 118 76Z" fill="#10A981" fillOpacity="0.45" />
      <rect x="42" y="22" width="56" height="72" rx="10" fill="#FFFFFF" stroke="#263B33" strokeWidth="2.2" />
      <rect x="57" y="16" width="26" height="12" rx="5" fill="#E8DCD0" stroke="#263B33" strokeWidth="2" />
      <path d="M53 42L56.5 45.5L63 39" stroke="#075B46" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="68" y1="42.5" x2="88" y2="42.5" stroke="#D99A38" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M53 56L56.5 59.5L63 53" stroke="#075B46" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="68" y1="56.5" x2="84" y2="56.5" stroke="#DCECE3" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M53 70L56.5 73.5L63 67" stroke="#075B46" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="68" y1="70.5" x2="80" y2="70.5" stroke="#DCECE3" strokeWidth="2.8" strokeLinecap="round" />
      <ellipse cx="98" cy="89" rx="14" ry="5" fill="#B87D22" />
      <ellipse cx="98" cy="83" rx="14" ry="5" fill="#D99A38" />
      <ellipse cx="98" cy="77" rx="14" ry="5" fill="#F5D393" />
      <circle cx="48" cy="30" r="2.2" fill="#D99A38" />
    </svg>
  );
}

export function ShgCommunityEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-16 w-16 shrink-0', className)}
    >
      <circle cx="40" cy="40" r="38" fill="#EEF5F1" stroke="#10A981" strokeWidth="2" />
      <circle cx="40" cy="23" r="6" fill="#D99A38" />
      <path d="M29 40C29 34 34 30 40 30C46 30 51 34 51 40" fill="#075B46" />
      <circle cx="24" cy="36" r="5" fill="#10A981" />
      <path d="M16 53C16 47.5 19.5 44 24 44C28.5 44 32 47.5 32 53" fill="#0A7358" />
      <circle cx="56" cy="36" r="5" fill="#10A981" />
      <path d="M48 53C48 47.5 51.5 44 56 44C60.5 44 64 47.5 64 53" fill="#0A7358" />
      <path d="M22 57C28 62 34 64 40 64C46 64 52 62 58 57" stroke="#D99A38" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyLedgerIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 112 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto h-20 w-24', className)}
    >
      <circle cx="56" cy="44" r="38" fill="#DCECE3" fillOpacity="0.65" />
      <rect x="28" y="22" width="56" height="44" rx="10" fill="#FFFFFF" stroke="#075B46" strokeWidth="2" />
      <rect x="38" y="34" width="36" height="5" rx="2.5" fill="#DCECE3" />
      <rect x="38" y="45" width="24" height="5" rx="2.5" fill="#DCECE3" />
      <circle cx="77" cy="59" r="11" fill="#FDF6E7" stroke="#D99A38" strokeWidth="2" />
      <path d="M77 54V59.5L80.5 61.5" stroke="#8A5A10" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HelpSupportIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-16 w-20 shrink-0', className)}
    >
      <circle cx="48" cy="38" r="34" fill="#DCECE3" fillOpacity="0.65" />
      <rect x="24" y="20" width="48" height="36" rx="10" fill="#FFFFFF" stroke="#075B46" strokeWidth="2" />
      <circle cx="48" cy="34" r="8" fill="#FDF6E7" stroke="#D99A38" strokeWidth="2" />
      <path d="M45.5 32.5C45.5 31 46.7 30 48 30C49.3 30 50.5 31 50.5 32.3C50.5 33.8 48 34.2 48 36" stroke="#8A5A10" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="48" cy="38.5" r="1" fill="#8A5A10" />
      <path d="M36 47H60" stroke="#10A981" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
