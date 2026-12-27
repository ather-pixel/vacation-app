'use client';

import React, { useId } from 'react';

export type SeasonKey = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonCardSeason = SeasonKey | 'q1' | 'q2' | 'q3' | 'q4';

export type FrostedVariant =
  | 'auth'
  | 'balanceLeft'
  | 'balanceRight'
  | 'calendar'
  | 'form'
  | 'myRequests'
  | 'overflowRequests'
  | 'leads'
  | 'whitelist'
  | 'employees'
  | 'requests';

export type SeasonCardVariant = FrostedVariant;

interface SeasonCardOverlayProps {
  season: SeasonCardSeason;
  variant: FrostedVariant;
  hangBottom?: boolean;
}

function normalizeSeason(season: SeasonCardSeason): SeasonKey {
  if (season === 'q1' || season === 'winter') return 'winter';
  if (season === 'q2' || season === 'spring') return 'spring';
  if (season === 'q3' || season === 'summer') return 'summer';
  return 'autumn';
}

function IcicleCluster({
  width = 48,
  height = 20,
  className = '',
  style,
}: {
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 48 20"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path
        d="M4 0 L9 0 L6.5 14 Z M13 0 L19 0 L16 19 Z M23 0 L28 0 L25.5 11 Z M32 0 L39 0 L35.5 16 Z M41 0 L45 0 L43 9 Z"
        fill="#e0f2fe"
        fillOpacity="0.82"
      />
      <path
        d="M15 0 L16.4 0 L16 16 Z M34.5 0 L36 0 L35.5 13 Z"
        fill="#7dd3fc"
        fillOpacity="0.7"
      />
    </svg>
  );
}

function SakuraBlossom({
  size = 18,
  className = '',
  style,
}: {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <g transform="translate(14 14)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <path
            key={deg}
            transform={`rotate(${deg})`}
            d="M0 0 C -3.8 -3.5, -4.5 -9.5, -1.6 -11.5 Q 0 -9.8 1.6 -11.5 C 4.5 -9.5, 3.8 -3.5, 0 0 Z"
            fill="#fbcfe8"
            fillOpacity="0.92"
          />
        ))}
        <circle r="2.1" fill="#fde68a" />
        <circle r="1" fill="#f472b6" />
      </g>
    </svg>
  );
}

function AutumnLeafMark({
  kind,
  size = 24,
  className = '',
  style,
}: {
  kind: 'maple' | 'oak' | 'birch';
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {kind === 'maple' && (
        <g transform="translate(20 21)">
          <path
            d="M0 12 L-2 7 L-10 6 L-7 1 L-14 -2 L-7 -5 L-8 -11 L-3 -7 L0 -16 L3 -7 L8 -11 L7 -5 L14 -2 L7 1 L10 6 L2 7 Z"
            fill="#f59e0b"
            fillOpacity="0.92"
            stroke="#fef08a"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          <path d="M0 15 L0 -10 M0 3 L-7 -1 M0 3 L7 -1" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'oak' && (
        <g transform="translate(20 21)">
          <path
            d="M0 13 C-7 11 -10 6 -6 3 C-12 0 -11 -7 -5 -8 C-7 -13 -3 -16 0 -15 C3 -16 7 -13 5 -8 C11 -7 12 0 6 3 C10 6 7 11 0 13 Z"
            fill="#ea580c"
            fillOpacity="0.92"
            stroke="#fdba74"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
          <path d="M0 16 L0 -11" stroke="#7c2d12" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'birch' && (
        <g transform="translate(20 21)">
          <path
            d="M0 12 C-10 6 -10 -6 0 -15 C10 -6 10 6 0 12 Z"
            fill="#dc2626"
            fillOpacity="0.88"
            stroke="#fca5a5"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          <path d="M0 15 L0 -11 M0 3 L-4 -1 M0 -2 L4 -6" stroke="#7f1d1d" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function SeasonCardOverlay({
  season,
  variant,
  hangBottom = false,
}: SeasonCardOverlayProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const resolved = normalizeSeason(season);

  const isAuth = variant === 'auth';
  const isWide =
    variant === 'calendar' ||
    variant === 'overflowRequests' ||
    variant === 'employees' ||
    variant === 'requests';
  const isCompact = variant === 'balanceLeft' || variant === 'balanceRight';
  const radiusClass = isAuth ? 'rounded-3xl' : 'rounded-2xl';

  if (resolved === 'winter') {
    const snowShadowId = `${uid}-snow-shadow`;
    const snowTopId = `${uid}-snow-top`;

    return (
      <>
        <style>{`
          @keyframes sc-winter-twinkle {
            0%, 100% { opacity: 0.32; transform: scale(0.84); }
            50% { opacity: 1; transform: scale(1.2); }
          }
          .sc-winter-twinkle { animation: sc-winter-twinkle 3.4s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) {
            .sc-winter-twinkle { animation: none !important; }
          }
        `}</style>

        {/* Крижаний відблиск та верхня підсвітка по всій ширині картки */}
        <div
          aria-hidden="true"
          className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${radiusClass} z-0`}
        >
          <div
            className="absolute inset-x-0 top-0 h-16"
            style={{
              background:
                'linear-gradient(180deg, rgba(125, 211, 252, 0.14) 0%, rgba(186, 230, 253, 0.05) 55%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(125,211,252,0.22) 0%, rgba(224,242,254,0.88) 34%, rgba(165,243,252,0.72) 68%, rgba(125,211,252,0.24) 100%)',
            }}
          />
          {hangBottom && (
            <div
              className="absolute inset-x-0 bottom-0 h-8"
              style={{
                background:
                  'linear-gradient(0deg, rgba(125, 211, 252, 0.13) 0%, transparent 100%)',
              }}
            />
          )}
        </div>

        {/* Снігова шапка на 100% ширини верхньої грані картки */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 -top-[6px] z-20"
        >
          <svg
            viewBox="0 0 1200 32"
            preserveAspectRatio="none"
            className={`w-full block ${isCompact ? 'h-[12px]' : 'h-[15px]'}`}
          >
            <defs>
              <linearGradient id={snowShadowId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={snowTopId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="65%" stopColor="#e0f2fe" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.72" />
              </linearGradient>
            </defs>
            <path
              d="M0,12 Q55,30 130,13 T280,17 Q370,29 460,12 T640,18 Q740,31 850,13 T1030,17 Q1125,28 1200,13 L1200,0 L0,0 Z"
              fill={`url(#${snowShadowId})`}
            />
            <path
              d="M0,8 Q60,21 140,8 T300,11 Q410,22 510,8 T710,12 Q830,22 950,9 T1100,14 Q1155,19 1200,9 L1200,0 L0,0 Z"
              fill={`url(#${snowTopId})`}
            />
          </svg>

          {!isCompact && (
            <>
              <IcicleCluster
                width={42}
                height={18}
                className="absolute top-[7px] left-5 drop-shadow-[0_2px_6px_rgba(125,211,252,0.45)]"
              />
              <IcicleCluster
                width={38}
                height={16}
                className="absolute top-[7px] right-6 drop-shadow-[0_2px_6px_rgba(125,211,252,0.42)]"
              />
            </>
          )}
          {isWide && (
            <>
              <IcicleCluster
                width={34}
                height={14}
                className="absolute top-[8px] left-[33%] drop-shadow-[0_2px_5px_rgba(125,211,252,0.36)]"
              />
              <IcicleCluster
                width={36}
                height={15}
                className="absolute top-[8px] right-[30%] drop-shadow-[0_2px_5px_rgba(125,211,252,0.38)]"
              />
              <span
                className="sc-winter-twinkle absolute top-[4px] left-[53%] w-1.5 h-1.5 rounded-full bg-white"
                style={{ boxShadow: '0 0 8px #e0f2fe' }}
              />
            </>
          )}
          <span
            className="sc-winter-twinkle absolute top-[3px] left-[16%] w-1.5 h-1.5 rounded-full bg-sky-100"
            style={{ animationDelay: '0.9s', boxShadow: '0 0 7px #bae6fd' }}
          />
          <span
            className="sc-winter-twinkle absolute top-[4px] right-[15%] w-1.5 h-1.5 rounded-full bg-cyan-100"
            style={{ animationDelay: '1.8s', boxShadow: '0 0 7px #67e8f9' }}
          />
        </div>

        {hangBottom && !isCompact && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-x-0 -bottom-[11px] z-20"
          >
            <IcicleCluster
              width={32}
              height={12}
              className="absolute top-0 left-8 opacity-75 drop-shadow-[0_2px_5px_rgba(125,211,252,0.32)]"
            />
            <IcicleCluster
              width={30}
              height={11}
              className="absolute top-0 right-10 opacity-75 drop-shadow-[0_2px_5px_rgba(125,211,252,0.3)]"
            />
          </div>
        )}
      </>
    );
  }

  if (resolved === 'spring') {
    const mossDeepId = `${uid}-moss-deep`;
    const mossTopId = `${uid}-moss-top`;

    return (
      <>
        <style>{`
          @keyframes sc-twinkle {
            0%, 100% { opacity: 0.35; transform: scale(0.88); }
            50% { opacity: 0.95; transform: scale(1.16); }
          }
          .sc-twinkle { animation: sc-twinkle 3.8s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) {
            .sc-twinkle { animation: none !important; }
          }
        `}</style>

        {/* М'яке смарагдове сяйво та верхня підсвітка по всій ширині картки */}
        <div
          aria-hidden="true"
          className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${radiusClass} z-0`}
        >
          <div
            className="absolute inset-x-0 top-0 h-16"
            style={{
              background:
                'linear-gradient(180deg, rgba(16, 185, 129, 0.14) 0%, rgba(251, 207, 232, 0.04) 55%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(52,211,153,0.18) 0%, rgba(167,243,208,0.68) 38%, rgba(251,207,232,0.55) 68%, rgba(52,211,153,0.18) 100%)',
            }}
          />
          {hangBottom && (
            <div
              className="absolute inset-x-0 bottom-0 h-8"
              style={{
                background:
                  'linear-gradient(0deg, rgba(16, 185, 129, 0.12) 0%, transparent 100%)',
              }}
            />
          )}
        </div>

        {/* Смуга моху, що тягнеться на 100% ширини картки */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 -top-[5px] z-20"
        >
          <svg
            viewBox="0 0 1200 32"
            preserveAspectRatio="none"
            className="w-full h-[14px] block"
          >
            <defs>
              <linearGradient id={mossDeepId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#047857" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={mossTopId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.7" />
                <stop offset="35%" stopColor="#6ee7b7" stopOpacity="0.88" />
                <stop offset="68%" stopColor="#34d399" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.65" />
              </linearGradient>
            </defs>
            <path
              d="M0,10 Q45,28 110,12 T240,15 Q310,27 380,11 T520,16 Q610,30 700,12 T860,17 Q960,29 1060,12 T1200,14 L1200,0 L0,0 Z"
              fill={`url(#${mossDeepId})`}
            />
            <path
              d="M0,7 Q50,18 125,8 T270,10 Q360,20 450,7 T640,11 Q750,19 860,7 T1050,12 Q1135,17 1200,8 L1200,0 L0,0 Z"
              fill={`url(#${mossTopId})`}
            />
          </svg>

          <SakuraBlossom
            size={isCompact ? 15 : 18}
            className="absolute -top-[4px] left-4 drop-shadow-[0_2px_6px_rgba(244,114,182,0.45)]"
          />
          <SakuraBlossom
            size={isCompact ? 13 : 16}
            className="absolute -top-[3px] right-5 rotate-12 drop-shadow-[0_2px_6px_rgba(244,114,182,0.4)]"
          />
          {isWide && (
            <>
              <SakuraBlossom
                size={15}
                className="absolute -top-[2px] left-[32%] -rotate-12 drop-shadow-[0_2px_5px_rgba(244,114,182,0.38)]"
              />
              <SakuraBlossom
                size={17}
                className="absolute -top-[4px] right-[29%] rotate-45 drop-shadow-[0_2px_6px_rgba(244,114,182,0.42)]"
              />
              <span
                className="sc-twinkle absolute top-[5px] left-[54%] w-1.5 h-1.5 rounded-full bg-emerald-200"
                style={{ boxShadow: '0 0 8px #a7f3d0' }}
              />
            </>
          )}
          {!isCompact && (
            <span
              className="sc-twinkle absolute top-[6px] left-[16%] w-1.5 h-1.5 rounded-full bg-pink-200"
              style={{ animationDelay: '1.1s', boxShadow: '0 0 7px #fbcfe8' }}
            />
          )}
          <span
            className="sc-twinkle absolute top-[4px] right-[14%] w-1.5 h-1.5 rounded-full bg-amber-200"
            style={{ animationDelay: '0.6s', boxShadow: '0 0 7px #fde68a' }}
          />
        </div>
      </>
    );
  }

  if (resolved === 'summer') {
    const waveBackId = `${uid}-wave-back`;
    const waveFrontId = `${uid}-wave-front`;

    return (
      <>
        <style>{`
          @keyframes sc-glint {
            0%, 100% { opacity: 0.3; transform: scale(0.85); }
            50% { opacity: 1; transform: scale(1.2); }
          }
          .sc-glint { animation: sc-glint 3.4s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) {
            .sc-glint { animation: none !important; }
          }
        `}</style>

        {/* Скляний морський відблиск і тепла літня підсвітка по всій ширині картки */}
        <div
          aria-hidden="true"
          className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${radiusClass} z-0`}
        >
          <div
            className="absolute inset-x-0 top-0 h-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(45, 212, 191, 0.14) 0%, rgba(251, 191, 36, 0.04) 55%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(94,234,212,0.22) 0%, rgba(153,246,228,0.8) 32%, rgba(253,230,138,0.68) 65%, rgba(94,234,212,0.25) 100%)',
            }}
          />
          {hangBottom && (
            <div
              className="absolute inset-x-0 bottom-0 h-7"
              style={{
                background:
                  'linear-gradient(0deg, rgba(45, 212, 191, 0.14) 0%, transparent 100%)',
              }}
            />
          )}
        </div>

        {/* Подвійна хвиля прибою по всій верхній грані картки */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 -top-[2px] z-20"
        >
          <svg
            viewBox="0 0 1200 28"
            preserveAspectRatio="none"
            className="w-full h-[13px] block"
          >
            <defs>
              <linearGradient id={waveBackId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#5eead4" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id={waveFrontId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.7" />
                <stop offset="48%" stopColor="#fde68a" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#5eead4" stopOpacity="0.72" />
              </linearGradient>
            </defs>
            <path
              d="M0,11 Q75,24 150,11 T300,11 T450,11 T600,11 T750,11 T900,11 T1050,11 T1200,11 L1200,0 L0,0 Z"
              fill={`url(#${waveBackId})`}
            />
            <path
              d="M0,6 Q90,15 180,6 T360,6 T540,6 T720,6 T900,6 T1080,6 T1200,6 L1200,0 L0,0 Z"
              fill={`url(#${waveFrontId})`}
            />
          </svg>

          <span
            className="sc-glint absolute -top-[1px] left-6 w-2 h-2 rounded-full bg-teal-200"
            style={{ boxShadow: '0 0 9px #5eead4' }}
          />
          <span
            className="sc-glint absolute top-[2px] right-7 w-2 h-2 rounded-full bg-amber-200"
            style={{ animationDelay: '1.2s', boxShadow: '0 0 9px #fde68a' }}
          />
          {isWide && (
            <>
              <span
                className="sc-glint absolute top-[1px] left-[36%] w-1.5 h-1.5 rounded-full bg-amber-100"
                style={{ animationDelay: '0.7s', boxShadow: '0 0 8px #fde68a' }}
              />
              <span
                className="sc-glint absolute top-[3px] right-[32%] w-1.5 h-1.5 rounded-full bg-teal-100"
                style={{ animationDelay: '1.9s', boxShadow: '0 0 8px #99f6e4' }}
              />
            </>
          )}
        </div>
      </>
    );
  }

  // Осінь (autumn / q4)
  return (
    <>
      <style>{`
        @keyframes sc-amber-glow {
          0%, 100% { opacity: 0.4; transform: scale(0.9); }
          50% { opacity: 0.95; transform: scale(1.15); }
        }
        .sc-amber-glow { animation: sc-amber-glow 4.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sc-amber-glow { animation: none !important; }
        }
      `}</style>

      {/* Мідно-бурштинова підсвітка по всій ширині картки */}
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${radiusClass} z-0`}
      >
        <div
          className="absolute inset-x-0 top-0 h-16"
          style={{
            background:
              'linear-gradient(180deg, rgba(234, 88, 12, 0.14) 0%, rgba(245, 158, 11, 0.05) 55%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[1.5px]"
          style={{
            background:
              'linear-gradient(90deg, rgba(234,88,12,0.22) 0%, rgba(251,191,36,0.72) 35%, rgba(220,38,38,0.48) 70%, rgba(251,146,60,0.22) 100%)',
          }}
        />
        {hangBottom && (
          <div
            className="absolute inset-x-0 bottom-0 h-7"
            style={{
              background:
                'linear-gradient(0deg, rgba(234, 88, 12, 0.12) 0%, transparent 100%)',
            }}
          />
        )}
      </div>

      {/* Опале листя у фіксованих пропорціях по кутах та уздовж верхнього краю */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20"
      >
        <AutumnLeafMark
          kind="maple"
          size={isCompact ? 20 : 24}
          className="absolute left-3 -rotate-12 drop-shadow-[0_3px_6px_rgba(245,158,11,0.35)]"
        />
        <AutumnLeafMark
          kind="oak"
          size={isCompact ? 18 : 22}
          className="absolute right-4 top-[1px] rotate-[22deg] drop-shadow-[0_3px_6px_rgba(234,88,12,0.35)]"
        />
        {isWide && (
          <>
            <AutumnLeafMark
              kind="birch"
              size={20}
              className="absolute left-[31%] top-[2px] rotate-[34deg] drop-shadow-[0_2px_6px_rgba(220,38,38,0.35)]"
            />
            <AutumnLeafMark
              kind="maple"
              size={21}
              className="absolute right-[28%] top-[1px] -rotate-[24deg] drop-shadow-[0_2px_6px_rgba(251,191,36,0.35)]"
            />
          </>
        )}
        <span
          className="sc-amber-glow absolute top-[8px] left-[19%] w-1.5 h-1.5 rounded-full bg-amber-200"
          style={{ boxShadow: '0 0 8px #fbbf24' }}
        />
        <span
          className="sc-amber-glow absolute top-[7px] right-[17%] w-1.5 h-1.5 rounded-full bg-orange-300"
          style={{ animationDelay: '1.3s', boxShadow: '0 0 8px #fb923c' }}
        />
      </div>
    </>
  );
}