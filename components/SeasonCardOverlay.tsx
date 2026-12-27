'use client';

import React, { useId } from 'react';

export type SeasonKey = 'winter' | 'spring' | 'summer' | 'autumn';

export type FrostedVariant =
  | 'balanceLeft'
  | 'balanceRight'
  | 'calendar'
  | 'form'
  | 'myRequests'
  | 'leads'
  | 'whitelist'
  | 'employees'
  | 'requests'
  | 'auth';

/* ============================================================================
-  ДОПОМІЖНІ ЕЛЕМЕНТИ (ЗИМОВІ ПІДВІСКИ ДЛЯ Q1)
- ========================================================================== */

function StringMountPin() {
  return (
    <span
      aria-hidden="true"
      className="w-1.5 h-1.5 rounded-full bg-cyan-100/95 -mt-[3px] shrink-0"
      style={{ boxShadow: '0 0 6px rgba(186, 230, 253, 0.95)' }}
    />
  );
}

function SilverGlassBauble({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.18} viewBox="0 0 22 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.45))' }}>
      <defs>
        <radialGradient id={`sb-${uid}`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="32%" stopColor="#e2e8f0" />
          <stop offset="68%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </radialGradient>
      </defs>
      <rect x="8.8" y="1" width="4.4" height="3.2" rx="0.9" fill="#cbd5e1" />
      <circle cx="11" cy="14" r="9.2" fill={`url(#sb-${uid})`} stroke="#e0f2fe" strokeWidth="0.45" strokeOpacity="0.55" />
      <ellipse cx="8" cy="10.2" rx="2.8" ry="1.8" transform="rotate(-25 8 10.2)" fill="#ffffff" opacity="0.65" />
    </svg>
  );
}

function GingerbreadManOrnament({ size = 22 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 28 32" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <linearGradient id={`gman-${uid}`} x1="6" y1="4" x2="22" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d99652" />
          <stop offset="55%" stopColor="#b57034" />
          <stop offset="100%" stopColor="#7f4719" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="2.6" r="1.6" stroke="#fde68a" strokeWidth="1" fill="none" />
      <circle cx="14" cy="8.5" r="5.2" fill={`url(#gman-${uid})`} stroke="#6c3912" strokeWidth="0.6" />
      <path
        d="M5 15.2 C3.5 15.2, 2.8 16.5, 3.3 17.8 C3.8 19, 5.2 19.3, 6.8 18.8 L10 17.8 L9.3 23.2 L7.2 27.6 C6.5 29, 7.2 30.6, 8.7 30.9 C10 31.2, 11.2 30.3, 11.7 28.9 L14 23.8 L16.3 28.9 C16.8 30.3, 18 31.2, 19.3 30.9 C20.8 30.6, 21.5 29, 20.8 27.6 L18.7 23.2 L18 17.8 L21.2 18.8 C22.8 19.3, 24.2 19, 24.7 17.8 C25.2 16.5, 24.5 15.2, 23 15.2 L18.4 13.7 C16.8 13.2, 11.2 13.2, 9.6 13.7 Z"
        fill={`url(#gman-${uid})`}
        stroke="#6c3912"
        strokeWidth="0.6"
      />
      <circle cx="12" cy="7.5" r="0.95" fill="#f8fafc" />
      <circle cx="16" cy="7.5" r="0.95" fill="#f8fafc" />
      <path d="M11.6 10.1 C12.8 11.5, 15.2 11.5, 16.4 10.1" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
      <circle cx="14" cy="18.2" r="1.2" fill="#67e8f9" />
      <circle cx="14" cy="21.5" r="1.2" fill="#fde68a" />
    </svg>
  );
}

function CandyCaneOrnament({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 24 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <clipPath id={`cane-${uid}`}>
          <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" />
        </clipPath>
      </defs>
      <g clipPath={`url(#cane-${uid})`}>
        <rect x="0" y="0" width="24" height="30" fill="#f8fafc" />
        <g stroke="#e11d48" strokeWidth="3.2">
          <line x1="-4" y1="6" x2="24" y2="-2" />
          <line x1="-4" y1="13" x2="24" y2="5" />
          <line x1="-4" y1="20" x2="24" y2="12" />
          <line x1="-4" y1="27" x2="24" y2="19" />
        </g>
      </g>
    </svg>
  );
}

function BellOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 24 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.35))' }}>
      <defs>
        <linearGradient id={`bell-${uid}`} x1="4" y1="6" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <path d="M12 6 C7.8 6, 6.2 10.5, 5.8 14.5 C5.4 17.6, 3.8 18.8, 3.2 19.6 C3 20.1, 3.3 20.7, 4 20.7 L20 20.7 C20.7 20.7, 21 20.1, 20.8 19.6 C20.2 18.8, 18.6 17.6, 18.2 14.5 C17.8 10.5, 16.2 6, 12 6 Z" fill={`url(#bell-${uid})`} />
      <circle cx="12" cy="21.6" r="2.1" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />
    </svg>
  );
}

function MittenOrnament({ size = 19 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id={`mit-${uid}`} x1="5" y1="8" x2="20" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <rect x="6" y="3" width="12.5" height="5" rx="2.5" fill="#f1f5f9" />
      <path d="M6.8 8 L17.6 8 L18.4 17.5 C18.8 22.8, 15.6 25.8, 11.6 25.8 C7.8 25.8, 5.4 23.2, 5.4 18.8 L5.4 16.2 L3.1 17.8 C1.9 18.6, 0.7 17.5, 1.3 16.2 L3.8 11.4 C4.6 9.8, 5.7 9, 6.8 8 Z" fill={`url(#mit-${uid})`} />
    </svg>
  );
}

function StockingOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id={`sock-${uid}`} x1="8" y1="6" x2="20" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="65%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>
      <rect x="8.2" y="2.5" width="11" height="4.8" rx="2.2" fill="#f8fafc" />
      <path d="M9.2 7.2 L18.2 7.2 L18.2 17.5 C18.2 21.8, 15.4 25.2, 10.6 25.2 L5.8 25.2 C3.4 25.2, 1.8 23.6, 2 21.2 C2.2 19, 3.8 17.6, 6 17.6 L9.2 17.6 Z" fill={`url(#sock-${uid})`} />
    </svg>
  );
}

function VintageIcicleOrnament({ size = 15 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.95} viewBox="0 0 18 36" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 7px rgba(103,232,249,0.5))' }}>
      <defs>
        <linearGradient id={`ice-${uid}`} x1="2" y1="5" x2="16" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#67e8f9" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path d="M9 4.2 C12.5 5.4, 13.8 8.2, 12.6 10.6 C11.4 13, 12.2 14.8, 11.4 17.5 C10.6 20.2, 10.2 24.4, 9 34 C7.8 24.4, 7.4 20.2, 6.6 17.5 C5.8 14.8, 6.6 13, 5.4 10.6 C4.2 8.2, 5.5 5.4, 9 4.2 Z" fill={`url(#ice-${uid})`} stroke="#e0f2fe" strokeWidth="0.6" />
    </svg>
  );
}

function DiamondBaubleOrnament({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 22 30" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`diam-${uid}`} x1="2" y1="6" x2="20" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#cbd5e1" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#334155" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <polygon points="11,5.2 20,15 11,27.5 2,15" fill={`url(#diam-${uid})`} stroke="#e0f2fe" strokeWidth="0.7" />
    </svg>
  );
}

function PatternedBaubleOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`pat-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f5f3ff" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="15.2" r="9.8" fill={`url(#pat-${uid})`} />
    </svg>
  );
}

function SnowflakeCrystalA({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="#e0f2fe" strokeWidth="1.25" strokeLinecap="round">
        <line x1="12" y1="1.8" x2="12" y2="22.2" />
        <line x1="3.2" y1="6.9" x2="20.8" y2="17.1" />
        <line x1="20.8" y1="6.9" x2="3.2" y2="17.1" />
      </g>
    </svg>
  );
}

function SnowflakeStarB({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="#a5f3fc" strokeWidth="1.2" strokeLinecap="round">
        <line x1="12" y1="1.5" x2="12" y2="22.5" />
        <line x1="1.5" y1="12" x2="22.5" y2="12" />
      </g>
      <polygon points="12,7.5 16.5,12 12,16.5 7.5,12" stroke="#ffffff" strokeWidth="1" fill="#e0f2fe" fillOpacity="0.22" />
    </svg>
  );
}

function SnowflakeLaceC({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon points="12,6.2 17,9.1 17,14.9 12,17.8 7,14.9 7,9.1" stroke="#bae6fd" strokeWidth="1.15" fill="none" />
      <circle cx="12" cy="12" r="2" fill="#f0f9ff" />
    </svg>
  );
}

function NorthStarOrnament({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 0.8 L13.8 10.2 L23.2 12 L13.8 13.8 L12 23.2 L10.2 13.8 L0.8 12 L10.2 10.2 Z" fill="#f0f9ff" />
    </svg>
  );
}

function FrostCornerPattern({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 88 52"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute top-0 ${flip ? 'right-0 -scale-x-100' : 'left-0'} w-[74px] sm:w-[88px] h-auto opacity-85 z-0`}
    >
      <g stroke="#bae6fd" strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.62">
        <path d="M1 2 Q18 8, 34 2" />
        <path d="M1 2 C10 14, 18 22, 34 26" />
        <path d="M1 12 C6 22, 10 34, 8 46" />
        <path d="M26 2 C38 9, 54 11, 78 4" />
      </g>
      <g fill="#f0f9ff" opacity="0.78">
        <circle cx="19" cy="10" r="1.05" />
        <circle cx="34" cy="26" r="1.2" />
        <circle cx="50" cy="16" r="1.05" />
      </g>
    </svg>
  );
}

/* ============================================================================
-  ОСНОВНИЙ СЕЗОННИЙ КАРКАС OVERLAY
- ========================================================================== */

export function SeasonCardOverlay({
  season = 'winter',
  variant,
  hangBottom = false,
}: {
  season?: SeasonKey;
  variant: FrostedVariant;
  hangBottom?: boolean;
}) {
  const isWide = variant === 'calendar' || variant === 'employees' || variant === 'requests';
  const radiusClass = variant === 'auth' ? 'rounded-3xl' : 'rounded-2xl';

  // --- Q2 ВЕСНА (МОХ І КРАПЛІ РОСИ) ---
  if (season === 'spring') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{ margin: 0 }}
      >
        {/* М'яке весняне підсвічування */}
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 1.5px 0 0 rgba(110, 231, 183, 0.35), inset 0 16px 24px -16px rgba(244, 114, 182, 0.16)',
            background: isWide
              ? 'radial-gradient(ellipse 26% 22% at 0% 0%, rgba(110, 231, 183, 0.12) 0%, transparent 70%), radial-gradient(ellipse 26% 22% at 100% 0%, rgba(244, 114, 182, 0.1) 0%, transparent 70%)'
              : 'radial-gradient(ellipse 48% 40% at 100% 0%, rgba(244, 114, 182, 0.12) 0%, transparent 70%)',
          }}
        />

        {/* Кутовий і верхній мох (весна) */}
        <svg className="absolute top-0 left-0 w-full h-[32px] opacity-90" preserveAspectRatio="none">
          <defs>
            <linearGradient id="springMoss" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="25%" stopColor="#166534" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="75%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
            <radialGradient id="dewDrop">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.1" />
            </radialGradient>
          </defs>
          {/* Фактура мохових подушечок */}
          <path d="M0,0 L0,14 C6,16, 12,9, 18,12 C24,15, 30,11, 36,13 C42,15, 48,9, 56,12 C64,15, 72,10, 80,11 C110,13, 140,8, 170,11 C200,14, 230,9, 260,11 L260,0 Z" fill="url(#springMoss)" opacity="0.88" />
          <path d="M0,0 L0,11 C14,14, 24,6, 38,9 C52,12, 64,8, 76,10 C92,12, 108,8, 124,11 C140,14, 156,9, 172,11 C200,13, 230,8, 250,10 L260,0 Z" fill="#14532d" opacity="0.65" />
          
          {/* Краплі роси */}
          <circle cx="12" cy="11" r="1.6" fill="url(#dewDrop)" />
          <circle cx="28" cy="9" r="1.3" fill="url(#dewDrop)" />
          <circle cx="44" cy="12" r="1.8" fill="url(#dewDrop)" />
          <circle cx="72" cy="10" r="1.4" fill="url(#dewDrop)" />
          <circle cx="112" cy="9" r="1.2" fill="url(#dewDrop)" />
          <circle cx="156" cy="11" r="1.6" fill="url(#dewDrop)" />
          <circle cx="210" cy="10" r="1.4" fill="url(#dewDrop)" />
        </svg>

        {/* Правий куточок (весна) */}
        <svg className="absolute top-0 right-0 w-[48px] h-[32px] opacity-90">
          <path d="M48,0 L18,0 C22,6, 26,12, 32,10 C38,8, 42,14, 48,15 Z" fill="url(#springMoss)" />
          <circle cx="34" cy="8" r="1.5" fill="url(#dewDrop)" />
          <circle cx="42" cy="11" r="1.2" fill="url(#dewDrop)" />
        </svg>
      </div>
    );
  }

  // --- Q3 ЛІТО (КАУСТИКА ВОДИ ТА СВІТЛЯЧКИ) ---
  if (season === 'summer') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{ margin: 0 }}
      >
        {/* Бірюзово-золотий кант і сонячні зайчики */}
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 1.5px 0 0 rgba(94, 234, 212, 0.42), inset 0 18px 24px -16px rgba(251, 191, 36, 0.15)',
            background: isWide
              ? 'radial-gradient(ellipse 26% 22% at 0% 0%, rgba(94, 234, 212, 0.14) 0%, transparent 72%), radial-gradient(ellipse 26% 22% at 100% 0%, rgba(251, 191, 36, 0.12) 0%, transparent 72%)'
              : 'radial-gradient(ellipse 52% 42% at 100% 0%, rgba(94, 234, 212, 0.14) 0%, transparent 72%)',
          }}
        />

        {/* Каустики та хвильовий відблиск у кутах */}
        <svg className="absolute top-0 left-0 w-full h-[28px] opacity-75" preserveAspectRatio="none">
          <defs>
            <linearGradient id="summerCaustic" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5eead4" stopOpacity="0.4" />
              <stop offset="25%" stopColor="#38bdf8" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.35" />
              <stop offset="75%" stopColor="#2dd4bf" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#5eead4" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M0,2 Q16,4, 32,1 Q48,6, 64,2 Q84,5, 104,1 Q134,7, 164,2 Q194,6, 224,2 Q244,5, 260,1" stroke="url(#summerCaustic)" strokeWidth="1.2" fill="none" />
          <path d="M4,1 Q24,7, 44,2 Q68,8, 92,3 Q118,7, 142,2 Q172,8, 202,2 Q232,7, 256,1" stroke="rgba(254, 240, 138, 0.28)" strokeWidth="0.85" fill="none" />
          
          {/* Дрібні світлячки / іскри */}
          <circle cx="18" cy="4" r="1.2" fill="#fde68a" style={{ filter: 'drop-shadow(0 0 3px #fbbf24)' }} />
          <circle cx="48" cy="2" r="1.0" fill="#99f6e4" />
          <circle cx="86" cy="5" r="1.3" fill="#fde68a" />
          <circle cx="132" cy="3" r="1.0" fill="#ffffff" />
          <circle cx="184" cy="5" r="1.2" fill="#2dd4bf" />
          <circle cx="230" cy="3" r="1.1" fill="#fde68a" />
        </svg>
      </div>
    );
  }

  // --- Q4 ОСІНЬ (МДНА ПАТИНА ТА ДУБОВЕ ЛИСТЯ) ---
  if (season === 'autumn') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{ margin: 0 }}
      >
        {/* Бурштиново-мідне сяйво */}
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 1.5px 0 0 rgba(251, 146, 60, 0.42), inset 0 18px 24px -16px rgba(234, 179, 8, 0.16)',
            background: isWide
              ? 'radial-gradient(ellipse 26% 22% at 0% 0%, rgba(251, 146, 60, 0.12) 0%, transparent 72%), radial-gradient(ellipse 26% 22% at 100% 0%, rgba(234, 179, 8, 0.12) 0%, transparent 72%)'
              : 'radial-gradient(ellipse 52% 42% at 100% 0%, rgba(251, 146, 60, 0.14) 0%, transparent 72%)',
          }}
        />

        {/* Патина та 1-2 притиснуті дубові листочки у верхньому правому куті */}
        <svg className="absolute top-0 right-0 w-[54px] h-[34px] opacity-90">
          <defs>
            <linearGradient id="autumnLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ea580c" />
              <stop offset="50%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id="patinaAmber" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ea580c" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.6" />
            </linearGradient>
          </defs>
          
          {/* Легкий наліт патини */}
          <path d="M54,0 L16,0 C22,4, 30,8, 38,7 C44,6, 48,11, 54,12 Z" fill="url(#patinaAmber)" opacity="0.62" />

          {/* Перший листочок (дубовий силует, притиснутий до кута) */}
          <path
            d="M51,2 C49,1, 46,3, 44,5 C41,7, 40,6, 38,8 C36,10, 38,12, 36,14 C35,15, 37,17, 39,18 C42,19, 44,16, 46,16 C48,16, 48,14, 50,11 C52,8, 51,5, 51,2 Z"
            fill="url(#autumnLeaf)"
            stroke="#451a03"
            strokeWidth="0.45"
          />
          {/* Другий менший листок поруч */}
          <path
            d="M41,3 C39,2, 37,4, 35,6 C33,8, 34,10, 32,12 C34,13, 36,11, 38,11 C40,11, 40,8, 41,5 Z"
            fill="#9a3412"
            stroke="#451a03"
            strokeWidth="0.4"
            opacity="0.85"
          />
        </svg>

        {/* Тонка мідна лінія по верхньому краю */}
        <div className="absolute top-0 left-0 right-10 h-[1.5px] bg-gradient-to-r from-orange-500/10 via-amber-600/35 to-orange-400/20" />
      </div>
    );
  }

  // --- Q1 ЗИМА (ПОВНИЙ СТИЛЬ З ІНЄЄМ ТА ПІДВІСКАМИ) ---
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{
          margin: 0,
          boxShadow:
            'inset 0 1.5px 0 0 rgba(224, 242, 254, 0.65), inset 0 22px 34px -18px rgba(125, 211, 252, 0.34), inset 14px 0 28px -22px rgba(186, 230, 253, 0.25), inset -14px 0 28px -22px rgba(186, 230, 253, 0.25)',
          background: isWide
            ? 'radial-gradient(ellipse 30% 24% at 0% 0%, rgba(186, 230, 253, 0.22) 0%, transparent 72%), radial-gradient(ellipse 30% 24% at 100% 0%, rgba(186, 230, 253, 0.2) 0%, transparent 72%)'
            : 'radial-gradient(ellipse 58% 50% at 100% 0%, rgba(186, 230, 253, 0.26) 0%, transparent 72%), radial-gradient(ellipse 36% 42% at 0% 0%, rgba(165, 243, 252, 0.16) 0%, transparent 72%)',
        }}
      >
        <FrostCornerPattern />
        <FrostCornerPattern flip />
      </div>

      {(variant === 'balanceLeft' || variant === 'leads') && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3 z-10">
          <div className="winter-ornament-sway flex flex-col items-center">
            <StringMountPin />
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <GingerbreadManOrnament size={22} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.5s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-cyan-200/40" />
            <SnowflakeCrystalA size={18} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.7s' }}>
            <StringMountPin />
            <div className="w-px h-9 bg-gradient-to-b from-cyan-100/75 to-white/40" />
            <BellOrnament size={18} />
          </div>
        </div>
      )}

      {(variant === 'balanceRight' || variant === 'whitelist') && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3.5 z-10">
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.8s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <CandyCaneOrnament size={16} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.0s' }}>
            <StringMountPin />
            <div className="w-px h-8 bg-gradient-to-b from-cyan-100/80 to-cyan-200/40" />
            <SnowflakeStarB size={18} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-3.1s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/80 to-purple-200/40" />
            <MittenOrnament size={19} />
          </div>
        </div>
      )}

      {variant === 'employees' && (
        <div aria-hidden="true" className="pointer-events-none select-none hidden sm:flex items-start gap-3.5 absolute top-0 right-6 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.9s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <NorthStarOrnament size={16} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.8s' }}>
            <StringMountPin />
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/80 to-cyan-200/40" />
            <SnowflakeLaceC size={19} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.6s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <DiamondBaubleOrnament size={15} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-purple-100/80 to-white/35" />
            <PatternedBaubleOrnament size={17} />
          </div>
        </div>
      )}

      {variant === 'requests' && (
        <div aria-hidden="true" className="pointer-events-none select-none hidden md:flex items-start gap-5 absolute top-0 left-[44%] -translate-x-1/2 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-3 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <VintageIcicleOrnament size={14} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.5s' }}>
            <StringMountPin />
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <StockingOrnament size={18} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.2s' }}>
            <StringMountPin />
            <div className="w-px h-3.5 bg-gradient-to-b from-cyan-100/85 to-cyan-200/45" />
            <SnowflakeLaceC size={20} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
            <StringMountPin />
            <div className="w-px h-4.5 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <DiamondBaubleOrnament size={15} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
            <StringMountPin />
            <div className="w-px h-6 bg-gradient-to-b from-purple-100/85 to-purple-200/45" />
            <PatternedBaubleOrnament size={17} />
          </div>
        </div>
      )}

      {variant === 'auth' && (
        <div aria-hidden="true" className="pointer-events-none select-none flex items-start justify-between w-full px-7 absolute top-full left-0 z-10">
          <div className="flex items-start gap-3">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
              <StringMountPin />
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/85 to-white/45" />
              <SilverGlassBauble size={14} />
            </div>
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.3s' }}>
              <StringMountPin />
              <div className="w-px h-9 bg-gradient-to-b from-cyan-200/80 to-white/40" />
              <SilverGlassBauble size={19} />
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.8s' }}>
              <StringMountPin />
              <div className="w-px h-7 bg-gradient-to-b from-purple-200/80 to-white/40" />
              <PatternedBaubleOrnament size={17} />
            </div>
          </div>
        </div>
      )}

      {variant === 'calendar' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
            <VintageIcicleOrnament size={15} />
          </div>
        </div>
      )}

      {variant === 'form' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-4 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <NorthStarOrnament size={16} />
          </div>
        </div>
      )}

      {hangBottom && (
        <div aria-hidden="true" className="pointer-events-none select-none hidden xl:flex items-start justify-between w-full px-6 absolute top-full left-0 z-10">
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.7s' }}>
              <StringMountPin />
              <div className="w-px h-8 bg-gradient-to-b from-cyan-200/80 to-white/40" />
              <StockingOrnament size={18} />
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
              <StringMountPin />
              <div className="w-px h-8 bg-gradient-to-b from-purple-200/75 to-purple-200/40" />
              <PatternedBaubleOrnament size={18} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}