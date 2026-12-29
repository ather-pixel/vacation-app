'use client';

import React, { useId } from 'react';

export function BrandIcon({
  size = 38,
  glow = true,
  className = '',
}: {
  size?: number;
  glow?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const neonId = `mvNeonGrad-${uid}`;
  const bgId = `mvBgGrad-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 select-none ${className}`}
      style={
        glow
          ? {
              filter:
                'drop-shadow(0 0 9px rgba(244, 63, 142, 0.38)) drop-shadow(0 0 14px rgba(252, 211, 125, 0.22))',
            }
          : undefined
      }
    >
      <defs>
        <linearGradient id={neonId} x1="8" y1="56" x2="56" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f43f8e" />
          <stop offset="48%" stopColor="#ff6b6b" />
          <stop offset="100%" stopColor="#fcd37d" />
        </linearGradient>
        <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#192136" />
          <stop offset="100%" stopColor="#0f1523" />
        </linearGradient>
      </defs>

      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        fill={`url(#${bgId})`}
        stroke={`url(#${neonId})`}
        strokeWidth="3.2"
      />

      <g transform="translate(0.6 0)">
        <g transform="rotate(11 40 24)">
          <rect
            x="28.5"
            y="13"
            width="22.5"
            height="21.5"
            rx="2.6"
            fill="#131a2b"
            stroke={`url(#${neonId})`}
            strokeWidth="2.1"
          />
          <rect
            x="31.5"
            y="16"
            width="16.5"
            height="12.5"
            rx="1.2"
            stroke={`url(#${neonId})`}
            strokeWidth="1.6"
          />
          <path
            d="M32.2 27.6 L36.8 21.8 L40.9 26 L44.1 22.8 L47.4 27.6"
            stroke={`url(#${neonId})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="43.8" cy="19.3" r="1.6" fill={`url(#${neonId})`} />
        </g>

        <path
          d="M14.5 29.5 H19.2 L21.2 25 H28.8 L30.8 29.5 H39.2 C41.6 29.5 43.5 31.4 43.5 33.8 V45.2 C43.5 47.6 41.6 49.5 39.2 49.5 H14.5 C12.1 49.5 10.2 47.6 10.2 45.2 V33.8 C10.2 31.4 12.1 29.5 14.5 29.5 Z"
          fill="#131a2b"
          stroke={`url(#${neonId})`}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="13.5" y="26" width="4.4" height="2.6" rx="1" fill={`url(#${neonId})`} />
        <rect
          x="35.6"
          y="33"
          width="4.4"
          height="3.2"
          rx="1"
          stroke={`url(#${neonId})`}
          strokeWidth="1.5"
        />
        <circle cx="25.8" cy="39.8" r="6.8" stroke={`url(#${neonId})`} strokeWidth="2.2" />
        <circle cx="25.8" cy="39.8" r="3.6" stroke={`url(#${neonId})`} strokeWidth="1.7" />

        <path
          d="M21.8 12.2 L22.8 15.6 L26.2 16.6 L22.8 17.6 L21.8 21 L20.8 17.6 L17.4 16.6 L20.8 15.6 Z"
          fill={`url(#${neonId})`}
        />
        <path
          d="M14.8 18.8 L15.5 20.8 L17.5 21.5 L15.5 22.2 L14.8 24.2 L14.1 22.2 L12.1 21.5 L14.1 20.8 Z"
          fill={`url(#${neonId})`}
        />
        <path
          d="M50 37.2 L50.8 39.6 L53.2 40.4 L50.8 41.2 L50 43.6 L49.2 41.2 L46.8 40.4 L49.2 39.6 Z"
          fill={`url(#${neonId})`}
        />
      </g>
    </svg>
  );
}

export function BrandLogo({
  subtitle,
  className = '',
}: {
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 min-w-0 ${className}`}>
      <BrandIcon size={38} />
      <div className="min-w-0 leading-tight">
        <span className="block text-lg sm:text-xl font-extrabold tracking-tight text-white truncate">
          Мої відпустки
        </span>
        {subtitle && (
          <span className="block text-[11px] font-medium text-slate-400 truncate">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
