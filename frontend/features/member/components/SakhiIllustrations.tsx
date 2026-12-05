import React from 'react';
import { cn } from '@/lib/utils';

export type SakhiLogoVariant = 'light' | 'dark' | 'mono' | 'light-bg' | 'dark-bg';

export function IndiraMitraLogoMark({
  className,
  variant = 'light',
}: {
  className?: string;
  variant?: SakhiLogoVariant;
}) {
  const isDark = variant === 'dark' || variant === 'dark-bg';
  const isMono = variant === 'mono';

  const forest = isDark ? '#FFFFFF' : isMono ? '#263B33' : '#075B46';
  const forestInner = isDark ? '#DCECE3' : isMono ? '#3B5249' : '#0D7F61';
  const emerald = isDark ? '#BCEAD5' : isMono ? '#496057' : '#10A981';
  const emeraldInner = isDark ? '#FFFFFF' : isMono ? '#5E746C' : '#26C296';
  const saffron = isMono ? '#263B33' : '#D99A38';
  const saffronBright = isMono ? '#496057' : '#E8B968';

  return (
    <svg
      width={40}
      height={40}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-10 w-10 shrink-0', className)}
    >
      {/* Radiant Top Keystone & Companion Nodes ("Mitra") */}
      <circle cx="32" cy="7.5" r="2.7" fill={saffronBright} />
      <circle cx="15" cy="18.5" r="2.9" fill={forest} />
      <circle cx="49" cy="18.5" r="2.9" fill={emerald} />
      {/* Secondary Blooming Lotus Petals (Sculpted Depth) */}
      <path d="M32 51C22 45 19 32 21 20C27 25 30 33 32 46Z" fill={forestInner} />
      <path d="M32 51C42 45 45 32 43 20C37 25 34 33 32 46Z" fill={emeraldInner} />
      {/* Outer Sheltering Lotus Petals */}
      <path d="M32 53C16 51 9 39 10 25C19 27 26 35 32 49Z" fill={forest} />
      <path d="M32 53C48 51 55 39 54 25C45 27 38 35 32 49Z" fill={emerald} />
      {/* Center Golden Lotus Heart ("Indira") */}
      <path d="M32 11C38.5 20.5 39 32 32 45C25 32 25.5 20.5 32 11Z" fill={saffron} />
      <path
        d="M32 16C35 22 35.4 29.5 32 37C28.6 29.5 29 22 32 16Z"
        fill={saffronBright}
        fillOpacity="0.68"
      />
      {/* Uniting Golden Trust Bridge */}
      <path
        d="M19 49.5C24.5 55.5 39.5 55.5 45 49.5"
        stroke={saffron}
        strokeWidth="3.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const SakhiLogoMark = IndiraMitraLogoMark;

export function IndiraMitraWordmark({
  variant = 'light',
  size = 'md',
  showSubtitle = true,
  subtitle = 'SHG Digital Governance & Financial Ledger',
  stacked = true,
  lang = 'en',
  className,
}: {
  variant?: 'light' | 'dark' | 'mono';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
  stacked?: boolean;
  lang?: 'en' | 'te';
  className?: string;
}) {
  const firstColor =
    variant === 'dark' ? 'text-white' : variant === 'mono' ? 'text-ink-primary' : 'text-brand-700';
  const secondColor =
    variant === 'dark'
      ? 'text-saffron-400'
      : variant === 'mono'
        ? 'text-ink-secondary'
        : 'text-saffron-500';
  const subColor =
    variant === 'dark' ? 'text-brand-100' : 'text-ink-muted';

  const markSize =
    size === 'lg' ? 'h-14 w-14' : size === 'md' ? 'h-11 w-11' : 'h-8 w-8';
  const titleSize =
    size === 'lg' ? 'text-[28px]' : size === 'md' ? 'text-[22px]' : 'text-[16px]';

  const firstWord = lang === 'te' ? 'ఇందిరా' : 'Indira';
  const secondWord = lang === 'te' ? 'మిత్ర' : 'Mitra';

  if (!stacked) {
    return (
      <div className={cn('inline-flex items-center gap-2', className)}>
        <IndiraMitraLogoMark className={markSize} variant={variant} />
        <div className="min-w-0 leading-none">
          <span className={cn('font-display font-extrabold tracking-tight', titleSize)}>
            <span className={firstColor}>{firstWord}</span>
            <span className={secondColor}>{secondWord}</span>
          </span>
          {showSubtitle && (
            <p className={cn('mt-0.5 truncate text-[10.5px] font-medium', subColor)}>{subtitle}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center text-center', className)}>
      <IndiraMitraLogoMark className={markSize} variant={variant} />
      <p className={cn('mt-1.5 font-display font-extrabold leading-none tracking-tight', titleSize)}>
        <span className={firstColor}>{firstWord}</span>
        <span className={secondColor}>{secondWord}</span>
      </p>
      {showSubtitle && (
        <p className={cn('mt-1.5 max-w-[260px] text-[12px] font-medium leading-snug', subColor)}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export const SakhiWordmark = IndiraMitraWordmark;

export function WelcomeCommunityIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={360}
      height={216}
      viewBox="0 0 360 216"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto w-full max-w-[330px]', className)}
    >
      <defs>
        <radialGradient id="welcomeWarmHalo" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#F9EBD0" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#DCECE3" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F7F5EF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="180" cy="118" rx="164" ry="96" fill="url(#welcomeWarmHalo)" />
      {/* Soft rural cottages & palm horizon */}
      <path d="M18 168C76 144 136 150 198 158C260 166 306 144 346 158V186H18V168Z" fill="#DCECE3" fillOpacity="0.7" />
      <rect x="40" y="138" width="28" height="20" rx="3" fill="#FFFFFF" stroke="#8AC0A3" strokeWidth="1.5" />
      <path d="M35 140L54 126L73 140" stroke="#D99A38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="292" y="136" width="30" height="22" rx="3" fill="#FFFFFF" stroke="#8AC0A3" strokeWidth="1.5" />
      <path d="M287 138L307 124L327 138" stroke="#D99A38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* Spreading Banyan Tree Canopy (Centrepiece matching Welcome Board) */}
      <path d="M184 156C182 132 183 114 185 96H196C197 115 198 134 201 156H184Z" fill="#7A5230" />
      <path d="M186 112L152 88M194 106L230 84" stroke="#7A5230" strokeWidth="5" strokeLinecap="round" />
      <circle cx="136" cy="72" r="34" fill="#10A981" fillOpacity="0.88" />
      <circle cx="188" cy="52" r="44" fill="#0A7358" />
      <circle cx="242" cy="74" r="34" fill="#10A981" fillOpacity="0.9" />
      <circle cx="164" cy="40" r="26" fill="#37B892" fillOpacity="0.65" />
      <circle cx="216" cy="42" r="24" fill="#37B892" fillOpacity="0.6" />
      <circle cx="152" cy="48" r="3" fill="#F5D393" />
      <circle cx="206" cy="36" r="3.5" fill="#F5D393" />
      <circle cx="248" cy="64" r="2.8" fill="#F5D393" />
      {/* Warm Sunlit Courtyard Floor */}
      <ellipse cx="180" cy="182" rx="146" ry="26" fill="#F3E6D3" />
      <ellipse cx="180" cy="179" rx="116" ry="18" fill="#FAF2E4" />
      {/* Five Indian SHG Women Seated in Circle with Ledger & Phone */}
      {/* Woman 1 (Far Left - Saffron Sari) */}
      <circle cx="76" cy="130" r="10" fill="#8C5332" />
      <circle cx="70" cy="128" r="5" fill="#1F2925" />
      <path d="M58 176C58 153 65 142 76 142C87 142 94 153 94 176H58Z" fill="#D99A38" />
      <path d="M62 146C70 154 81 162 92 170" stroke="#B87D22" strokeWidth="3.5" strokeLinecap="round" />
      {/* Woman 2 (Left Mid - Emerald & Rose Sari) */}
      <circle cx="122" cy="124" r="10" fill="#9A5F3D" />
      <circle cx="117" cy="121" r="4.8" fill="#1F2925" />
      <path d="M104 170C104 146 111 136 122 136C133 136 140 146 140 170H104Z" fill="#C44D69" />
      <path d="M110 140C118 148 128 156 138 164" stroke="#E8B968" strokeWidth="2.8" strokeLinecap="round" />
      {/* Woman 3 (Center - Forest Teal Sari with Tablet/Ledger) */}
      <circle cx="178" cy="120" r="10.5" fill="#8D5534" />
      <circle cx="178" cy="113" r="5.5" fill="#1F2925" />
      <path d="M158 166C158 143 166 132 178 132C190 132 198 143 198 166H158Z" fill="#075B46" />
      <path d="M164 137C172 144 184 152 195 158" stroke="#D99A38" strokeWidth="3" strokeLinecap="round" />
      <rect x="167" y="152" width="22" height="15" rx="3" fill="#FFFFFF" stroke="#263B33" strokeWidth="1.6" />
      <line x1="171" y1="158" x2="185" y2="158" stroke="#10A981" strokeWidth="2" strokeLinecap="round" />
      {/* Woman 4 (Right Mid - Teal & Amber Sari) */}
      <circle cx="236" cy="124" r="10" fill="#9A5F3D" />
      <circle cx="241" cy="121" r="4.8" fill="#1F2925" />
      <path d="M218 170C218 146 225 136 236 136C247 136 254 146 254 170H218Z" fill="#10A981" />
      <path d="M222 144C231 151 241 158 250 165" stroke="#075B46" strokeWidth="2.8" strokeLinecap="round" />
      {/* Woman 5 (Far Right - Emerald & Saffron Sari) */}
      <circle cx="284" cy="131" r="10" fill="#8C5332" />
      <circle cx="290" cy="128" r="5" fill="#1F2925" />
      <path d="M266 177C266 154 273 143 284 143C295 143 302 154 302 177H266Z" fill="#0A7358" />
      <path d="M270 148C279 155 289 163 298 171" stroke="#E8B968" strokeWidth="3.2" strokeLinecap="round" />
      {/* Foreground Leaf Accents */}
      <path d="M44 196C36 188 40 176 50 176C52 184 50 192 44 196Z" fill="#10A981" fillOpacity="0.65" />
      <path d="M316 196C324 188 320 176 310 176C308 184 310 192 316 196Z" fill="#10A981" fillOpacity="0.65" />
    </svg>
  );
}

export function OnboardingFinanceIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={320}
      height={210}
      viewBox="0 0 320 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto w-full max-w-[300px]', className)}
    >
      <circle cx="160" cy="112" r="92" fill="#FDF6E7" />
      <circle cx="160" cy="112" r="72" stroke="#F2DEC0" strokeWidth="2" strokeDasharray="6 6" />
      {/* Leaf canopy */}
      <path d="M84 58C96 42 122 36 142 46C122 60 100 66 84 58Z" fill="#DCECE3" />
      <path d="M236 58C224 42 198 36 178 46C198 60 220 66 236 58Z" fill="#DCECE3" />
      {/* Left Woman (Coral Rose Sari) */}
      <circle cx="94" cy="88" r="14" fill="#9A5F3D" />
      <circle cx="88" cy="85" r="7" fill="#1F2925" />
      <path d="M68 176C68 134 78 112 94 112C110 112 120 134 120 176H68Z" fill="#D15672" />
      <path d="M74 122C86 134 100 146 114 156" stroke="#F5D393" strokeWidth="3.5" strokeLinecap="round" />
      {/* Right Woman (Saffron Sari) */}
      <circle cx="226" cy="88" r="14" fill="#8C5332" />
      <circle cx="232" cy="85" r="7" fill="#1F2925" />
      <path d="M200 176C200 134 210 112 226 112C242 112 252 134 252 176H200Z" fill="#D99A38" />
      <path d="M206 122C218 134 232 146 246 156" stroke="#075B46" strokeWidth="3.5" strokeLinecap="round" />
      {/* Center Leader Woman (Forest Emerald Sari) */}
      <circle cx="160" cy="76" r="15.5" fill="#9A5F3D" />
      <circle cx="160" cy="67" r="7.5" fill="#1F2925" />
      <path d="M124 182C124 132 138 104 160 104C182 104 196 132 196 182H124Z" fill="#075B46" />
      <path d="M132 116C148 128 166 138 188 148" stroke="#10A981" strokeWidth="4" strokeLinecap="round" />
      {/* Digital Passbook Tablet */}
      <rect x="134" y="138" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#263B33" strokeWidth="2.2" />
      <rect x="140" y="144" width="24" height="6" rx="2" fill="#075B46" />
      <circle cx="173" cy="154" r="6" fill="#D99A38" />
      <line x1="140" y1="158" x2="162" y2="158" stroke="#DCECE3" strokeWidth="3" strokeLinecap="round" />
      <line x1="140" y1="165" x2="156" y2="165" stroke="#10A981" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function OnboardingOneAppIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={320}
      height={210}
      viewBox="0 0 320 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto w-full max-w-[300px]', className)}
    >
      <circle cx="128" cy="108" r="82" fill="#EEF5F1" />
      {/* Smiling SHG Woman Holding Phone */}
      <circle cx="116" cy="74" r="15" fill="#9A5F3D" />
      <circle cx="111" cy="68" r="7.5" fill="#1F2925" />
      <path d="M84 184C84 134 96 104 116 104C136 104 148 134 148 184H84Z" fill="#D99A38" />
      <path d="M90 118C104 128 118 142 134 154" stroke="#075B46" strokeWidth="4" strokeLinecap="round" />
      {/* Phone with Verified Check */}
      <rect x="142" y="96" width="26" height="44" rx="5" fill="#263B33" />
      <rect x="145" y="100" width="20" height="34" rx="3" fill="#FFFFFF" />
      <circle cx="155" cy="117" r="6" fill="#10A981" />
      <path d="M152 117L154.2 119.2L158.5 114.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      {/* Floating Feature Badges matching Board 1 Slide 2 */}
      <rect x="182" y="34" width="106" height="32" rx="10" fill="#FFFFFF" stroke="#E8DCD0" strokeWidth="1.5" />
      <circle cx="198" cy="50" r="8" fill="#DCECE3" />
      <circle cx="198" cy="50" r="4" fill="#075B46" />
      <rect x="213" y="45" width="58" height="9" rx="4.5" fill="#263B33" fillOpacity="0.82" />

      <rect x="192" y="76" width="106" height="32" rx="10" fill="#FFFFFF" stroke="#E8DCD0" strokeWidth="1.5" />
      <circle cx="208" cy="92" r="8" fill="#FDF6E7" />
      <circle cx="208" cy="92" r="4" fill="#D99A38" />
      <rect x="223" y="87" width="52" height="9" rx="4.5" fill="#075B46" />

      <rect x="188" y="118" width="106" height="32" rx="10" fill="#FFFFFF" stroke="#E8DCD0" strokeWidth="1.5" />
      <circle cx="204" cy="134" r="8" fill="#FDEEEE" />
      <circle cx="204" cy="134" r="4" fill="#C44D69" />
      <rect x="219" y="129" width="56" height="9" rx="4.5" fill="#496057" />

      <rect x="176" y="160" width="106" height="32" rx="10" fill="#FFFFFF" stroke="#E8DCD0" strokeWidth="1.5" />
      <circle cx="192" cy="176" r="8" fill="#EEF5F9" />
      <circle cx="192" cy="176" r="4" fill="#1E5B70" />
      <rect x="207" y="171" width="54" height="9" rx="4.5" fill="#075B46" />
    </svg>
  );
}

export function GrowTogetherIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={300}
      height={200}
      viewBox="0 0 300 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto w-full max-w-[270px]', className)}
    >
      <circle cx="150" cy="106" r="84" fill="#FDF6E7" />
      <circle cx="150" cy="106" r="64" fill="#DCECE3" fillOpacity="0.45" />
      {/* Sprout Growing from Coin Stack */}
      <path d="M150 96V42" stroke="#075B46" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M150 66C124 62 110 40 116 24C136 24 150 42 150 66Z" fill="#10A981" />
      <path d="M150 56C174 52 188 32 182 18C164 18 150 34 150 56Z" fill="#075B46" />
      {/* Rich Gold Rupee Coin Stacks */}
      <ellipse cx="104" cy="156" rx="28" ry="8" fill="#8A5A10" />
      <ellipse cx="104" cy="147" rx="28" ry="8" fill="#B87D22" />
      <ellipse cx="104" cy="138" rx="28" ry="8" fill="#D99A38" />
      <ellipse cx="104" cy="129" rx="28" ry="8" fill="#F5D393" />

      <ellipse cx="196" cy="156" rx="28" ry="8" fill="#8A5A10" />
      <ellipse cx="196" cy="147" rx="28" ry="8" fill="#B87D22" />
      <ellipse cx="196" cy="138" rx="28" ry="8" fill="#D99A38" />
      <ellipse cx="196" cy="129" rx="28" ry="8" fill="#E8B968" />
      <ellipse cx="196" cy="120" rx="28" ry="8" fill="#F9EBD0" />

      <ellipse cx="150" cy="166" rx="34" ry="9.5" fill="#8A5A10" />
      <ellipse cx="150" cy="155" rx="34" ry="9.5" fill="#B87D22" />
      <ellipse cx="150" cy="144" rx="34" ry="9.5" fill="#D99A38" />
      <ellipse cx="150" cy="133" rx="34" ry="9.5" fill="#E8B968" />
      <ellipse cx="150" cy="122" rx="34" ry="9.5" fill="#F9EBD0" />
      <text x="150" y="126" textAnchor="middle" fill="#8A5A10" fontSize="13" fontWeight="bold">
        ₹
      </text>
      <circle cx="82" cy="54" r="3" fill="#D99A38" />
      <circle cx="222" cy="48" r="3.5" fill="#10A981" />
    </svg>
  );
}

export function RuralSunriseIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={390}
      height={84}
      viewBox="0 0 390 84"
      preserveAspectRatio="none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('block w-full', className)}
    >
      <defs>
        <linearGradient id="sakhiSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F7F5EF" stopOpacity="0" />
          <stop offset="100%" stopColor="#DCECE3" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <rect width="390" height="84" fill="url(#sakhiSkyGrad)" />
      <circle cx="322" cy="24" r="17" fill="#F9EBD0" />
      <circle cx="322" cy="24" r="10" fill="#D99A38" fillOpacity="0.88" />
      <path d="M0 64C74 42 152 46 226 60C284 72 336 48 390 56V84H0V64Z" fill="#B8D7C5" fillOpacity="0.65" />
      <path d="M0 70C96 52 198 70 294 52C334 45 362 51 390 58V84H0V70Z" fill="#10A981" fillOpacity="0.35" />
      <rect x="42" y="42" width="4.5" height="22" rx="2" fill="#075B46" />
      <circle cx="44" cy="36" r="11" fill="#075B46" />
      <rect x="64" y="49" width="3.5" height="15" rx="1.5" fill="#0A7358" />
      <circle cx="65.5" cy="44" r="8" fill="#10A981" />
      <path d="M144 44L170 26L196 44V68H144V44Z" fill="#FFFFFF" stroke="#075B46" strokeWidth="1.8" />
      <path d="M138 46L170 22L202 46" stroke="#D99A38" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="164" y="51" width="12" height="17" rx="2" fill="#075B46" />
      <rect x="268" y="44" width="4.5" height="20" rx="2" fill="#075B46" />
      <circle cx="270" cy="37" r="10" fill="#0A7358" />
    </svg>
  );
}

export function GoldCoinsSproutIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={88}
      height={88}
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-20 w-20 shrink-0', className)}
    >
      <circle cx="44" cy="44" r="39" fill="rgba(255,255,255,0.12)" />
      <path d="M51 34V16" stroke="#DCECE3" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M51 23C41 21 35 14 37 8C45 8 51 15 51 23Z" fill="#7DE0B8" />
      <path d="M51 25C60 23 66 16 64 10C56 10 51 17 51 25Z" fill="#DCECE3" />
      {/* Back Gold Stack */}
      <ellipse cx="32" cy="64" rx="13" ry="4.5" fill="#8A5A10" />
      <ellipse cx="32" cy="59" rx="13" ry="4.5" fill="#B87D22" />
      <ellipse cx="32" cy="54" rx="13" ry="4.5" fill="#D99A38" />
      <ellipse cx="32" cy="49" rx="13" ry="4.5" fill="#F5D393" />
      {/* Front Taller Gold Stack */}
      <ellipse cx="52" cy="66" rx="15" ry="5" fill="#8A5A10" />
      <ellipse cx="52" cy="60.5" rx="15" ry="5" fill="#B87D22" />
      <ellipse cx="52" cy="55" rx="15" ry="5" fill="#D99A38" />
      <ellipse cx="52" cy="49.5" rx="15" ry="5" fill="#E8B968" />
      <ellipse cx="52" cy="44" rx="15" ry="5" fill="#F9EBD0" />
      <circle cx="24" cy="30" r="2.2" fill="#F9EBD0" fillOpacity="0.8" />
    </svg>
  );
}

export const SavingsJarIllustration = GoldCoinsSproutIllustration;
export const PiggyBankIllustration = GoldCoinsSproutIllustration;
export const GoldCoinsIllustration = GoldCoinsSproutIllustration;

export function ShgBannerIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={360}
      height={108}
      viewBox="0 0 360 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('w-full', className)}
    >
      <rect width="360" height="108" rx="16" fill="#EEF5F1" />
      <circle cx="72" cy="32" r="28" fill="#B8D7C5" fillOpacity="0.55" />
      <circle cx="180" cy="24" r="34" fill="#DCECE3" />
      <circle cx="294" cy="34" r="28" fill="#F9EBD0" fillOpacity="0.7" />
      <path d="M0 90C90 76 180 86 270 74C310 69 338 74 360 80V108H0V90Z" fill="#DCECE3" />
      {[
        { x: 58, sari: '#D15672', trim: '#F5D393' },
        { x: 118, sari: '#D99A38', trim: '#075B46' },
        { x: 180, sari: '#075B46', trim: '#E8B968' },
        { x: 242, sari: '#10A981', trim: '#FFFFFF' },
        { x: 302, sari: '#B87D22', trim: '#F9EBD0' },
      ].map((w) => (
        <g key={w.x}>
          <circle cx={w.x} cy="48" r="10.5" fill="#8C5332" />
          <circle cx={w.x} cy="41" r="5" fill="#1F2925" />
          <path d={`M${w.x - 19} 102C${w.x - 19} 73 ${w.x - 11} 60 ${w.x} 60C${w.x + 11} 60 ${w.x + 19} 73 ${w.x + 19} 102H${w.x - 19}Z`} fill={w.sari} />
          <path d={`M${w.x - 12} 66L${w.x + 12} 86`} stroke={w.trim} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

export function MeetingCircleIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={360}
      height={116}
      viewBox="0 0 360 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('w-full', className)}
    >
      <rect width="360" height="116" rx="16" fill="#FAF5EC" />
      <circle cx="290" cy="40" r="36" fill="#DCECE3" fillOpacity="0.65" />
      <path d="M276 88V52H286V88H276Z" fill="#7A5230" />
      <circle cx="281" cy="36" r="24" fill="#0A7358" />
      <circle cx="305" cy="42" r="17" fill="#10A981" />
      <ellipse cx="145" cy="96" rx="112" ry="13" fill="#E8DCD0" fillOpacity="0.7" />
      {[
        { x: 64, sari: '#075B46' },
        { x: 118, sari: '#D15672' },
        { x: 174, sari: '#D99A38' },
        { x: 228, sari: '#10A981' },
      ].map((w) => (
        <g key={w.x}>
          <circle cx={w.x} cy="48" r="9.5" fill="#9A5F3D" />
          <circle cx={w.x} cy="42" r="4.5" fill="#1F2925" />
          <path d={`M${w.x - 16} 94C${w.x - 16} 70 ${w.x - 9} 59 ${w.x} 59C${w.x + 9} 59 ${w.x + 16} 70 ${w.x + 16} 94H${w.x - 16}Z`} fill={w.sari} />
        </g>
      ))}
    </svg>
  );
}

export function GrievanceSupportIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={120}
      height={100}
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('mx-auto h-24 w-28 shrink-0', className)}
    >
      <circle cx="60" cy="50" r="46" fill="#FDF6E7" />
      <path d="M40 32C40 20 48.5 13 60 13C71.5 13 80 20 80 32" stroke="#263B33" strokeWidth="3" strokeLinecap="round" />
      <rect x="35" y="29" width="7" height="12" rx="3.5" fill="#075B46" />
      <rect x="78" y="29" width="7" height="12" rx="3.5" fill="#075B46" />
      <circle cx="60" cy="34" r="14" fill="#9A5F3D" />
      <circle cx="60" cy="24" r="8" fill="#1F2925" />
      <path d="M28 92C28 65 40 50 60 50C80 50 92 65 92 92H28Z" fill="#D99A38" />
      <rect x="38" y="72" width="44" height="22" rx="4" fill="#263B33" />
      <circle cx="60" cy="83" r="3" fill="#10A981" />
    </svg>
  );
}

export function NoLoansIllustration({ className }: { className?: string }) {
  return (
    <svg
      width={144}
      height={120}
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
    </svg>
  );
}

export function ShgCommunityEmblem({ className }: { className?: string }) {
  return (
    <svg
      width={80}
      height={80}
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
      width={112}
      height={88}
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
      width={96}
      height={76}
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
