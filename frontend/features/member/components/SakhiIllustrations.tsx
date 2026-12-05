import React from 'react';
import { cn } from '@/lib/utils';

export function SakhiLogoMark({
  className,
  variant = 'light-bg',
}: {
  className?: string;
  variant?: 'light-bg' | 'dark-bg';
}) {
  const leafDark = variant === 'dark-bg' ? '#A7E3C6' : '#086B50';
  const leafMid = variant === 'dark-bg' ? '#34D399' : '#10A981';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-10 w-10 shrink-0', className)}
    >
      {/* Rising Saffron Lotus / Sunrise Crown */}
      <path d="M32 10C28 15.5 27 22 32 28C37 22 36 15.5 32 10Z" fill="#F59E0B" />
      <path d="M22.5 15.5C21 20.5 23 26 28.5 28.5C28 23 25.5 18.5 22.5 15.5Z" fill="#FBBF24" />
      <path d="M41.5 15.5C43 20.5 41 26 35.5 28.5C36 23 38.5 18.5 41.5 15.5Z" fill="#FBBF24" />
      {/* Inner Emerald Community Leaves */}
      <path d="M12 28C22 29 28 36 30.5 46C20 44.5 14 37.5 12 28Z" fill={leafMid} />
      <path d="M52 28C42 29 36 36 33.5 46C44 44.5 50 37.5 52 28Z" fill={leafMid} />
      {/* Outer Forest Green Leaves / Hands */}
      <path d="M9 37C19 39 26.5 46 32 54C20 53.5 11.5 46.5 9 37Z" fill={leafDark} />
      <path d="M55 37C45 39 37.5 46 32 54C44 53.5 52.5 46.5 55 37Z" fill={leafDark} />
      <circle cx="32" cy="51.5" r="2.2" fill="#F59E0B" />
    </svg>
  );
}

export function RuralSunriseIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('w-full', className)}
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8F5EE" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#DFF4EA" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect width="360" height="116" rx="18" fill="url(#skyGrad)" />
      {/* Warm Sun */}
      <circle cx="292" cy="34" r="22" fill="#FEF3C7" />
      <circle cx="292" cy="34" r="14" fill="#F59E0B" fillOpacity="0.9" />
      {/* Distant Hill */}
      <path d="M0 94C70 60 148 64 218 82C270 95 316 74 360 80V116H0V94Z" fill="#A7E3C6" fillOpacity="0.65" />
      {/* Foreground Lush Meadow */}
      <path d="M0 100C92 78 184 96 274 78C312 70 338 76 360 84V116H0V100Z" fill="#10A981" fillOpacity="0.32" />
      {/* Stylized Trees Left */}
      <rect x="44" y="68" width="5" height="22" rx="2" fill="#086B50" />
      <circle cx="46.5" cy="60" r="13" fill="#086B50" fillOpacity="0.9" />
      <rect x="66" y="75" width="4" height="17" rx="2" fill="#0A7E5E" />
      <circle cx="68" cy="69" r="9.5" fill="#10A981" />
      {/* Cozy Rural Community Home */}
      <path d="M126 68L152 48L178 68V94H126V68Z" fill="#FFFFFF" stroke="#086B50" strokeWidth="2" />
      <path d="M120 70L152 44L184 70" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="146" y="76" width="12" height="18" rx="2" fill="#086B50" />
      {/* Community Tree Right */}
      <rect x="242" y="70" width="5" height="22" rx="2" fill="#086B50" />
      <circle cx="244.5" cy="61" r="12" fill="#0A7E5E" />
      {/* Gentle Sparkles */}
      <circle cx="96" cy="34" r="2.5" fill="#10A981" fillOpacity="0.5" />
      <circle cx="204" cy="28" r="2" fill="#F59E0B" fillOpacity="0.6" />
    </svg>
  );
}

export function PiggyBankIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-16 w-16 shrink-0', className)}
    >
      <circle cx="44" cy="44" r="40" fill="rgba(255,255,255,0.14)" />
      {/* Coin dropping */}
      <circle cx="46" cy="20" r="8" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
      <path d="M43.5 17.5H48.5M43.5 20H48.5M46 17.5C47.2 17.5 47.6 20 45 20.5L48.5 23.5" stroke="#FFFBEB" strokeWidth="1.4" strokeLinecap="round" />
      {/* Terracotta / Saffron Savings Pot */}
      <ellipse cx="46" cy="54" rx="22" ry="18" fill="#FBBF24" />
      <ellipse cx="46" cy="54" rx="18" ry="14" fill="#F59E0B" />
      <rect x="37" y="34" width="18" height="4.5" rx="2.2" fill="#78350F" />
      <circle cx="62" cy="50" r="2.3" fill="#78350F" />
      {/* Feet & Ear */}
      <rect x="32" y="67" width="6" height="8" rx="3" fill="#D97706" />
      <rect x="52" y="67" width="6" height="8" rx="3" fill="#D97706" />
      <path d="M56 39L64 34L61 44Z" fill="#F59E0B" />
    </svg>
  );
}

export function GoldCoinsIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 76 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-14 w-14 shrink-0', className)}
    >
      <circle cx="38" cy="38" r="34" fill="#FEF3C7" fillOpacity="0.7" />
      {/* Left short stack */}
      <ellipse cx="26" cy="54" rx="12" ry="4.5" fill="#D97706" />
      <ellipse cx="26" cy="49" rx="12" ry="4.5" fill="#F59E0B" />
      <ellipse cx="26" cy="44" rx="12" ry="4.5" fill="#FBBF24" />
      {/* Right tall stack */}
      <ellipse cx="47" cy="54" rx="13" ry="4.5" fill="#B45309" />
      <ellipse cx="47" cy="48.5" rx="13" ry="4.5" fill="#D97706" />
      <ellipse cx="47" cy="43" rx="13" ry="4.5" fill="#F59E0B" />
      <ellipse cx="47" cy="37.5" rx="13" ry="4.5" fill="#FBBF24" />
      <ellipse cx="47" cy="32" rx="13" ry="4.5" fill="#FDE68A" />
      {/* Emerald Rupee Badge */}
      <circle cx="24" cy="28" r="9" fill="#086B50" />
      <path d="M21 24.5H27M21 27H27M23.5 24.5C25 24.5 25.5 27.5 22 28L26.5 32" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function NoLoansIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto h-24 w-28', className)}
    >
      <circle cx="60" cy="48" r="42" fill="#E8F5EE" />
      {/* Clean Ledger Document */}
      <rect x="34" y="20" width="44" height="56" rx="8" fill="#FFFFFF" stroke="#086B50" strokeWidth="2.5" />
      <line x1="43" y1="34" x2="68" y2="34" stroke="#10A981" strokeWidth="3" strokeLinecap="round" />
      <line x1="43" y1="44" x2="62" y2="44" stroke="#A7E3C6" strokeWidth="3" strokeLinecap="round" />
      <line x1="43" y1="54" x2="56" y2="54" stroke="#A7E3C6" strokeWidth="3" strokeLinecap="round" />
      {/* Sprouting Growth Coin Stack */}
      <ellipse cx="78" cy="70" rx="13" ry="4.5" fill="#D97706" />
      <ellipse cx="78" cy="64" rx="13" ry="4.5" fill="#F59E0B" />
      <ellipse cx="78" cy="58" rx="13" ry="4.5" fill="#FBBF24" />
      {/* Check Seal */}
      <circle cx="60" cy="68" r="10" fill="#086B50" />
      <path d="M55.5 68L58.5 71L65 64.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
      <circle cx="40" cy="40" r="38" fill="#E8F5EE" stroke="#10A981" strokeWidth="2" />
      {/* Symbolic 3-member circle of solidarity */}
      <circle cx="40" cy="23" r="6" fill="#F59E0B" />
      <path d="M29 40C29 34 34 30 40 30C46 30 51 34 51 40" fill="#086B50" />
      <circle cx="24" cy="36" r="5" fill="#10A981" />
      <path d="M16 53C16 47.5 19.5 44 24 44C28.5 44 32 47.5 32 53" fill="#0A7E5E" />
      <circle cx="56" cy="36" r="5" fill="#10A981" />
      <path d="M48 53C48 47.5 51.5 44 56 44C60.5 44 64 47.5 64 53" fill="#0A7E5E" />
      <path d="M22 57C28 62 34 64 40 64C46 64 52 62 58 57" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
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
      <circle cx="56" cy="44" r="38" fill="#E8F5EE" />
      <rect x="28" y="22" width="56" height="44" rx="10" fill="#FFFFFF" stroke="#10A981" strokeWidth="2" />
      <rect x="38" y="34" width="36" height="5" rx="2.5" fill="#DFF4EA" />
      <rect x="38" y="45" width="24" height="5" rx="2.5" fill="#DFF4EA" />
      <circle cx="77" cy="59" r="11" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
      <path d="M77 54V59.5L80.5 61.5" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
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
      <circle cx="48" cy="38" r="34" fill="#E8F5EE" />
      <rect x="24" y="20" width="48" height="36" rx="10" fill="#FFFFFF" stroke="#086B50" strokeWidth="2" />
      <circle cx="48" cy="34" r="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
      <path d="M45.5 32.5C45.5 31 46.7 30 48 30C49.3 30 50.5 31 50.5 32.3C50.5 33.8 48 34.2 48 36" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="48" cy="38.5" r="1" fill="#B45309" />
      <path d="M36 47H60" stroke="#10A981" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
