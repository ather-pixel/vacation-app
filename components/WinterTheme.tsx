'use client';

import React, { useEffect, useId, useRef } from 'react';

interface CanvasFlake {
  x: number;
  y: number;
  r: number;
  layer: 0 | 1 | 2;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
  tint: string;
  crystal: boolean;
  rot: number;
  rotSpeed: number;
}

interface SilkTrail {
  x: number;
  yRatio: number;
  length: number;
  slope: number;
  arch: number;
  thickness: number;
  speed: number;
  opacity: number;
  phase: number;
  specks: { t: number; offsetY: number; r: number; alpha: number }[];
}

interface SnowSparkleDot {
  left: string;
  bottom: string;
  size: number;
  delay: string;
}

interface TreeLight {
  x: number;
  y: number;
  r: number;
  color: string;
  star: boolean;
  delay: number;
}

interface TreeHelixGeometry {
  frontPaths: string[];
  backPaths: string[];
  lights: TreeLight[];
}

const BANK_SPARKLES: SnowSparkleDot[] = [
  { left: '4%', bottom: '32px', size: 2.2, delay: '0.3s' },
  { left: '11%', bottom: '42px', size: 2.5, delay: '1.7s' },
  { left: '19%', bottom: '28px', size: 2.0, delay: '0.9s' },
  { left: '28%', bottom: '36px', size: 2.6, delay: '2.4s' },
  { left: '38%', bottom: '24px', size: 2.2, delay: '1.2s' },
  { left: '49%', bottom: '38px', size: 2.8, delay: '0.5s' },
  { left: '58%', bottom: '28px', size: 2.0, delay: '2.0s' },
  { left: '67%', bottom: '36px', size: 2.4, delay: '1.3s' },
  { left: '75%', bottom: '25px', size: 2.8, delay: '0.7s' },
  { left: '83%', bottom: '44px', size: 2.5, delay: '2.6s' },
  { left: '90%', bottom: '50px', size: 3.0, delay: '1.0s' },
  { left: '96%', bottom: '34px', size: 2.2, delay: '0.2s' },
];

/* ============================================================================
 *  МАТЕМАТИЧНО РІВНА 3D-СПІРАЛЬ ЯЛИНКИ (детермінована, без помилок гідрації)
 * ========================================================================== */

function buildHelixGeometry(
  cx: number,
  yTop: number,
  height: number,
  turns: number,
  phaseOffset: number,
  lightStep: number,
  includeTail: boolean
): TreeHelixGeometry {
  const steps = 260;
  const frontPaths: string[] = [];
  const backPaths: string[] = [];
  const lights: TreeLight[] = [];

  let activeFront: string[] = [];
  let activeBack: string[] = [];
  let lastFront: { x: number; y: number } | null = null;
  let lastBack: { x: number; y: number } | null = null;

  const palette = ['#ffffff', '#e0f2fe', '#67e8f9', '#c4b5fd'];

  const samplePoint = (t: number) => {
    const theta = t * turns * Math.PI * 2 + phaseOffset;
    const rx = 11 + Math.pow(t, 0.94) * 119;
    const ry = 4.5 + t * 22.5;
    const x = cx + rx * Math.sin(theta);
    const y = yTop + t * height + ry * Math.cos(theta);
    const z = Math.cos(theta);
    return { x, y, z };
  };

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = samplePoint(t);
    const cmd = `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;

    if (p.z >= 0) {
      if (activeFront.length === 0) {
        if (lastBack) {
          activeFront.push(`M ${lastBack.x.toFixed(1)} ${lastBack.y.toFixed(1)}`);
          activeFront.push(`L ${cmd}`);
        } else {
          activeFront.push(`M ${cmd}`);
        }
      } else {
        activeFront.push(`L ${cmd}`);
      }
      if (activeBack.length > 0) {
        activeBack.push(`L ${cmd}`);
        backPaths.push(activeBack.join(' '));
        activeBack = [];
      }
      lastFront = p;

      if (lightStep > 0 && i > 10 && i % lightStep === 0 && p.z > 0.16) {
        const lightIdx = lights.length;
        const isStar = lightIdx % 4 === 0;
        lights.push({
          x: Number(p.x.toFixed(1)),
          y: Number((p.y + (((lightIdx % 3) - 1) * 4.5)).toFixed(1)),
          r: isStar ? 2.6 + (lightIdx % 2) * 1.1 : 1.4 + (lightIdx % 3) * 0.65,
          color: palette[lightIdx % palette.length],
          star: isStar,
          delay: Number(((lightIdx * 0.43) % 3.1).toFixed(2)),
        });
      }
    } else {
      if (activeBack.length === 0) {
        if (lastFront) {
          activeBack.push(`M ${lastFront.x.toFixed(1)} ${lastFront.y.toFixed(1)}`);
          activeBack.push(`L ${cmd}`);
        } else {
          activeBack.push(`M ${cmd}`);
        }
      } else {
        activeBack.push(`L ${cmd}`);
      }
      if (activeFront.length > 0) {
        activeFront.push(`L ${cmd}`);
        frontPaths.push(activeFront.join(' '));
        activeFront = [];
      }
      lastBack = p;
    }
  }

  if (activeFront.length > 1) frontPaths.push(activeFront.join(' '));
  if (activeBack.length > 1) backPaths.push(activeBack.join(' '));

  if (includeTail && lastFront) {
    // Витончений нижній розворот стрічки праворуч
    frontPaths.push('M 244.0 344.0 C 276.0 356.0, 294.0 340.0, 286.0 324.0');
  }

  return { frontPaths, backPaths, lights };
}

const MAIN_HELIX = buildHelixGeometry(160, 74, 292, 5.25, -1.25, 9, true);
const ACCENT_HELIX = buildHelixGeometry(160, 82, 280, 5.25, -0.45, 22, false);

const INNER_CONE_SPARKLES: { x: number; y: number; r: number; color: string; delay: number }[] = [
  { x: 146, y: 122, r: 1.5, color: '#ffffff', delay: 0.4 },
  { x: 174, y: 146, r: 1.3, color: '#67e8f9', delay: 1.3 },
  { x: 132, y: 184, r: 1.6, color: '#e0f2fe', delay: 2.1 },
  { x: 192, y: 204, r: 1.4, color: '#c4b5fd', delay: 0.8 },
  { x: 118, y: 248, r: 1.7, color: '#a5f3fc', delay: 1.7 },
  { x: 162, y: 266, r: 1.8, color: '#ffffff', delay: 2.5 },
  { x: 208, y: 284, r: 1.5, color: '#e0f2fe', delay: 0.2 },
  { x: 96, y: 316, r: 1.6, color: '#c4b5fd', delay: 1.1 },
  { x: 144, y: 326, r: 1.9, color: '#67e8f9', delay: 1.9 },
  { x: 188, y: 334, r: 1.5, color: '#ffffff', delay: 2.7 },
  { x: 226, y: 330, r: 1.4, color: '#a5f3fc', delay: 0.6 },
  { x: 122, y: 344, r: 1.4, color: '#e0f2fe', delay: 1.5 },
];

/* ============================================================================
 *  12 УНІКАЛЬНИХ ПІДВІСНИХ ПРИКРАС (із useId(), без колізій градієнтів)
 * ========================================================================== */

function GingerbreadManOrnament({ size = 22 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const bodyId = `gmanBody-${uid}`;
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 28 32" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <linearGradient id={bodyId} x1="6" y1="4" x2="22" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d99652" />
          <stop offset="55%" stopColor="#b57034" />
          <stop offset="100%" stopColor="#7f4719" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="2.6" r="1.6" stroke="#fde68a" strokeWidth="1" fill="none" />
      <circle cx="14" cy="8.5" r="5.2" fill={`url(#${bodyId})`} stroke="#6c3912" strokeWidth="0.6" />
      <path
        d="M5 15.2 C3.5 15.2, 2.8 16.5, 3.3 17.8 C3.8 19, 5.2 19.3, 6.8 18.8 L10 17.8 L9.3 23.2 L7.2 27.6 C6.5 29, 7.2 30.6, 8.7 30.9 C10 31.2, 11.2 30.3, 11.7 28.9 L14 23.8 L16.3 28.9 C16.8 30.3, 18 31.2, 19.3 30.9 C20.8 30.6, 21.5 29, 20.8 27.6 L18.7 23.2 L18 17.8 L21.2 18.8 C22.8 19.3, 24.2 19, 24.7 17.8 C25.2 16.5, 24.5 15.2, 23 15.2 L18.4 13.7 C16.8 13.2, 11.2 13.2, 9.6 13.7 Z"
        fill={`url(#${bodyId})`}
        stroke="#6c3912"
        strokeWidth="0.6"
      />
      <path d="M5.6 15.5 C6.3 16.5, 6 17.8, 6.7 18.6" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M22.4 15.5 C21.7 16.5, 22 17.8, 21.3 18.6" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M7.6 26.8 C8.8 26.1, 10.3 26.8, 11.5 27.4" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20.4 26.8 C19.2 26.1, 17.7 26.8, 16.5 27.4" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="0.95" fill="#f8fafc" />
      <circle cx="16" cy="7.5" r="0.95" fill="#f8fafc" />
      <path d="M11.6 10.1 C12.8 11.5, 15.2 11.5, 16.4 10.1" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
      <path d="M11.7 14.3 L14 15.2 L11.7 16.1 Z M16.3 14.3 L14 15.2 L16.3 16.1 Z" fill="#f43f5e" />
      <circle cx="14" cy="18.2" r="1.2" fill="#67e8f9" />
      <circle cx="14" cy="21.5" r="1.2" fill="#fde68a" />
    </svg>
  );
}

function CandyCaneOrnament({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const clipId = `caneClip-${uid}`;
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 24 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <clipPath id={clipId}>
          <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="24" height="30" fill="#f8fafc" />
        <g stroke="#e11d48" strokeWidth="3.2">
          <line x1="-4" y1="6" x2="24" y2="-2" />
          <line x1="-4" y1="13" x2="24" y2="5" />
          <line x1="-4" y1="20" x2="24" y2="12" />
          <line x1="-4" y1="27" x2="24" y2="19" />
          <line x1="-4" y1="34" x2="24" y2="26" />
        </g>
      </g>
      <path d="M16.2 26.2 L16.2 9.5 C16.2 6, 13.4 3.1, 10 3.1" stroke="#ffffff" strokeWidth="0.9" strokeOpacity="0.7" strokeLinecap="round" transform="translate(1 0)" />
      <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" stroke="#fecdd3" strokeWidth="0.5" strokeOpacity="0.65" />
    </svg>
  );
}

function BellOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const goldId = `bellGold-${uid}`;
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 24 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.35))' }}>
      <defs>
        <linearGradient id={goldId} x1="4" y1="6" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <path d="M12 5.2 C9 2, 6.2 4.5, 9.5 6.4 L12 6.4 Z" fill="#f43f5e" />
      <path d="M12 5.2 C15 2, 17.8 4.5, 14.5 6.4 L12 6.4 Z" fill="#e11d48" />
      <circle cx="12" cy="5.8" r="1.4" fill="#fda4af" />
      <path d="M12 6 C7.8 6, 6.2 10.5, 5.8 14.5 C5.4 17.6, 3.8 18.8, 3.2 19.6 C3 20.1, 3.3 20.7, 4 20.7 L20 20.7 C20.7 20.7, 21 20.1, 20.8 19.6 C20.2 18.8, 18.6 17.6, 18.2 14.5 C17.8 10.5, 16.2 6, 12 6 Z" fill={`url(#${goldId})`} />
      <path d="M9.6 8.8 C8.5 11.2, 8.2 14.6, 7.2 17.6" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.65" strokeLinecap="round" />
      <circle cx="12" cy="21.6" r="2.1" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />
    </svg>
  );
}

function MittenOrnament({ size = 19 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const redId = `mittenRed-${uid}`;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id={redId} x1="5" y1="8" x2="20" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <rect x="6" y="3" width="12.5" height="5" rx="2.5" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.6" />
      <path d="M6.8 8 L17.6 8 L18.4 17.5 C18.8 22.8, 15.6 25.8, 11.6 25.8 C7.8 25.8, 5.4 23.2, 5.4 18.8 L5.4 16.2 L3.1 17.8 C1.9 18.6, 0.7 17.5, 1.3 16.2 L3.8 11.4 C4.6 9.8, 5.7 9, 6.8 8 Z" fill={`url(#${redId})`} />
      <path d="M12.2 13.8 L12.9 15.8 L15 16.2 L12.9 16.8 L12.2 18.8 L11.5 16.8 L9.4 16.2 L11.5 15.8 Z" fill="#fef3c7" opacity="0.92" />
    </svg>
  );
}

function StockingOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const velvetId = `stockingVelvet-${uid}`;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id={velvetId} x1="8" y1="6" x2="20" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="65%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>
      <rect x="8.2" y="2.5" width="11" height="4.8" rx="2.2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
      <path d="M9.2 7.2 L18.2 7.2 L18.2 17.5 C18.2 21.8, 15.4 25.2, 10.6 25.2 L5.8 25.2 C3.4 25.2, 1.8 23.6, 2 21.2 C2.2 19, 3.8 17.6, 6 17.6 L9.2 17.6 Z" fill={`url(#${velvetId})`} />
      <path d="M6 17.6 C3.8 17.6, 2.2 19, 2 21.2 C1.8 23.6, 3.4 25.2, 5.8 25.2 L7.4 25.2 C6.4 22.8, 6.4 19.6, 7.2 17.6 Z" fill="#fef3c7" opacity="0.9" />
      <path d="M18.2 18.2 C15.2 18.4, 13.6 20.6, 13.8 23.8 C16.6 22.8, 18.2 20.6, 18.2 18.2 Z" fill="#fef3c7" opacity="0.88" />
    </svg>
  );
}

function VintageIcicleOrnament({ size = 15 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const iceId = `vIce-${uid}`;
  return (
    <svg width={size} height={size * 1.95} viewBox="0 0 18 36" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 7px rgba(103,232,249,0.5))' }}>
      <defs>
        <linearGradient id={iceId} x1="2" y1="5" x2="16" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.45" />
          <stop offset="72%" stopColor="#a5f3fc" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <rect x="6.5" y="1" width="5" height="3.2" rx="1" fill="#cbd5e1" />
      <path d="M9 4.2 C12.5 5.4, 13.8 8.2, 12.6 10.6 C11.4 13, 12.2 14.8, 11.4 17.5 C10.6 20.2, 10.2 24.4, 9 34 C7.8 24.4, 7.4 20.2, 6.6 17.5 C5.8 14.8, 6.6 13, 5.4 10.6 C4.2 8.2, 5.5 5.4, 9 4.2 Z" fill={`url(#${iceId})`} stroke="#e0f2fe" strokeWidth="0.6" />
      <path d="M6.4 9.5 C8.5 10.4, 10.6 10.4, 12.2 9.2" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.75" />
      <path d="M6.8 15.6 C8.4 16.4, 10.2 16.4, 11.4 15.4" stroke="#ffffff" strokeWidth="0.75" strokeOpacity="0.65" />
      <line x1="7.8" y1="6.4" x2="8.8" y2="30" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.7" strokeLinecap="round" />
    </svg>
  );
}

function DiamondBaubleOrnament({ size = 16 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const glassId = `diamGlass-${uid}`;
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 22 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.48))' }}>
      <defs>
        <linearGradient id={glassId} x1="2" y1="6" x2="20" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#cbd5e1" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#334155" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect x="8.5" y="2" width="5" height="3.2" rx="1" fill="#e2e8f0" />
      <polygon points="11,5.2 20,15 11,27.5 2,15" fill={`url(#${glassId})`} stroke="#e0f2fe" strokeWidth="0.7" />
      <polyline points="2,15 11,13 20,15" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.7" />
      <line x1="11" y1="5.2" x2="11" y2="27.5" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.6" />
      <polygon points="11,5.2 14.5,14 11,27.5" fill="#bae6fd" fillOpacity="0.22" />
    </svg>
  );
}

function PatternedBaubleOrnament({ size = 18 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const baubleId = `patBauble-${uid}`;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 10px rgba(167,139,250,0.55))' }}>
      <defs>
        <radialGradient id={baubleId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f5f3ff" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
      </defs>
      <rect x="9.5" y="1.5" width="5" height="3.4" rx="1" fill="#ddd6fe" />
      <circle cx="12" cy="15.2" r="9.8" fill={`url(#${baubleId})`} />
      <polyline points="2.8,15.5 6,12.5 9,15.5 12,12.5 15,15.5 18,12.5 21.2,15.5" stroke="#f5f3ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <circle cx="7.5" cy="18.6" r="1" fill="#fde68a" opacity="0.85" />
      <circle cx="12" cy="19.5" r="1" fill="#e0f2fe" opacity="0.9" />
      <circle cx="16.5" cy="18.6" r="1" fill="#fde68a" opacity="0.85" />
    </svg>
  );
}

function SnowflakeCrystalA({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 5px rgba(186,230,253,0.75))' }}>
      <g stroke="#e0f2fe" strokeWidth="1.25" strokeLinecap="round">
        <line x1="12" y1="1.8" x2="12" y2="22.2" />
        <line x1="3.2" y1="6.9" x2="20.8" y2="17.1" />
        <line x1="20.8" y1="6.9" x2="3.2" y2="17.1" />
        <path d="M9.4 5 L12 7.5 L14.6 5" />
        <path d="M9.4 19 L12 16.5 L14.6 19" />
        <path d="M5.2 10.6 L8.1 10.1 L7.6 7.1" />
        <path d="M18.8 13.4 L15.9 13.9 L16.4 16.9" />
        <path d="M16.4 7.1 L15.9 10.1 L18.8 10.6" />
        <path d="M7.6 16.9 L8.1 13.9 L5.2 13.4" />
      </g>
    </svg>
  );
}

function SnowflakeStarB({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(103,232,249,0.7))' }}>
      <g stroke="#a5f3fc" strokeWidth="1.2" strokeLinecap="round">
        <line x1="12" y1="1.5" x2="12" y2="22.5" />
        <line x1="1.5" y1="12" x2="22.5" y2="12" />
        <line x1="4.8" y1="4.8" x2="19.2" y2="19.2" />
        <line x1="19.2" y1="4.8" x2="4.8" y2="19.2" />
      </g>
      <polygon points="12,7.5 16.5,12 12,16.5 7.5,12" stroke="#ffffff" strokeWidth="1" fill="#e0f2fe" fillOpacity="0.22" />
    </svg>
  );
}

function SnowflakeLaceC({ size = 21 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(224,242,254,0.75))' }}>
      <polygon points="12,6.2 17,9.1 17,14.9 12,17.8 7,14.9 7,9.1" stroke="#bae6fd" strokeWidth="1.15" fill="none" />
      <g stroke="#f0f9ff" strokeWidth="1.1" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="6.2" />
        <line x1="12" y1="17.8" x2="12" y2="22" />
        <line x1="3.3" y1="7" x2="7" y2="9.1" />
        <line x1="17" y1="14.9" x2="20.7" y2="17" />
        <line x1="20.7" y1="7" x2="17" y2="9.1" />
        <line x1="7" y1="14.9" x2="3.3" y2="17" />
      </g>
      <circle cx="12" cy="2" r="1.2" fill="#ffffff" />
      <circle cx="12" cy="22" r="1.2" fill="#ffffff" />
      <circle cx="3.3" cy="7" r="1.2" fill="#e0f2fe" />
      <circle cx="20.7" cy="17" r="1.2" fill="#e0f2fe" />
      <circle cx="20.7" cy="7" r="1.2" fill="#e0f2fe" />
      <circle cx="3.3" cy="17" r="1.2" fill="#e0f2fe" />
    </svg>
  );
}

function NorthStarOrnament({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(103,232,249,0.85))' }}>
      <path d="M12 0.8 L13.8 10.2 L23.2 12 L13.8 13.8 L12 23.2 L10.2 13.8 L0.8 12 L10.2 10.2 Z" fill="#f0f9ff" />
      <path d="M7 7 L12 10.8 L17 7 L13.2 12 L17 17 L12 13.2 L7 17 L10.8 12 Z" fill="#a5f3fc" opacity="0.65" />
    </svg>
  );
}

/* ============================================================================
 *  ФОНОВА ХУРТОВИНА-ШЛЕЙФ НА <canvas> (шовковисті вигнуті потоки + сніг)
 * ========================================================================== */

function drawMiniCrystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
  }
  ctx.stroke();
}

export function WinterBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Плавні снігові шари + рідкісні міні-сніжинки
    const count = Math.min(130, Math.max(72, Math.floor(width / 13)));
    const palette = ['#ffffff', '#e0f2fe', '#bae6fd', '#cffafe'];
    const flakes: CanvasFlake[] = Array.from({ length: count }, (_, idx) => {
      const roll = (idx * 37) % 100;
      const layer: 0 | 1 | 2 = roll < 54 ? 0 : roll < 90 ? 1 : 2;
      const crystal = layer === 1 && idx % 13 === 0;
      const r = crystal
        ? 4.6 + Math.random() * 2.6
        : layer === 0
        ? 0.8 + Math.random() * 1.1
        : layer === 1
        ? 1.7 + Math.random() * 1.6
        : 5.0 + Math.random() * 5.2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        layer,
        speedY: layer === 0 ? 18 + Math.random() * 16 : layer === 1 ? 34 + Math.random() * 24 : 56 + Math.random() * 32,
        driftX: layer === 0 ? 18 + Math.random() * 14 : layer === 1 ? 30 + Math.random() * 22 : 46 + Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
        opacity: crystal ? 0.42 : layer === 0 ? 0.24 + Math.random() * 0.26 : layer === 1 ? 0.32 + Math.random() * 0.3 : 0.09 + Math.random() * 0.1,
        tint: palette[idx % palette.length],
        crystal,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.55,
      };
    });

    // Шовковисті вигнуті шлейфи заметілі (як на референсі)
    const trails: SilkTrail[] = [0.22, 0.44, 0.64, 0.78, 0.88].map((yRatio, i) => ({
      x: (i / 5) * width - 220,
      yRatio,
      length: 480 + (i % 3) * 190,
      slope: -(0.14 + (i % 3) * 0.055),
      arch: (i % 2 === 0 ? -1 : 1) * (36 + (i % 3) * 18),
      thickness: 22 + (i % 3) * 12,
      speed: 32 + i * 8,
      opacity: i >= 2 ? 0.095 : 0.06,
      phase: i * 1.4,
      specks: Array.from({ length: 7 }, (_, k) => ({
        t: 0.14 + k * 0.12,
        offsetY: ((k * 17) % 15) - 7,
        r: 0.9 + (k % 3) * 0.55,
        alpha: 0.32 + (k % 3) * 0.18,
      })),
    }));

    const evalCubic = (p0: number, p1: number, p2: number, p3: number, t: number) => {
      const m = 1 - t;
      return m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3;
    };

    const drawFrame = (timeSec: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      const windWave = 0.72 + 0.38 * Math.sin(timeSec * 0.22) + 0.18 * Math.sin(timeSec * 0.09 + 1.1);

      // 1. Вигнуті шовковисті шлейфи заметілі позаду
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.lineCap = 'round';
      for (const tr of trails) {
        tr.x += tr.speed * windWave * dt;
        if (tr.x - tr.length * 0.35 > width + 220) {
          tr.x = -tr.length - 120;
        }

        const baseWave = Math.sin(timeSec * 0.35 + tr.phase) * 20;
        const sx = tr.x;
        const sy = height * tr.yRatio + baseWave;
        const ex = sx + tr.length;
        const ey = sy + tr.length * tr.slope;
        const c1x = sx + tr.length * 0.32;
        const c1y = sy + tr.length * tr.slope * 0.25 + tr.arch;
        const c2x = sx + tr.length * 0.68;
        const c2y = sy + tr.length * tr.slope * 0.75 - tr.arch * 0.7;

        const layers = [
          { w: tr.thickness * 1.45, a: tr.opacity * 0.38, col: '186,230,253' },
          { w: tr.thickness * 0.56, a: tr.opacity * 0.85, col: '224,242,254' },
          { w: Math.max(1.8, tr.thickness * 0.1), a: tr.opacity * 1.75, col: '255,255,255' },
        ];

        for (const l of layers) {
          const g = ctx.createLinearGradient(sx, sy, ex, ey);
          g.addColorStop(0, `rgba(${l.col},0)`);
          g.addColorStop(0.24, `rgba(${l.col},${(l.a * 0.68).toFixed(4)})`);
          g.addColorStop(0.54, `rgba(${l.col},${l.a.toFixed(4)})`);
          g.addColorStop(0.84, `rgba(${l.col},${(l.a * 0.44).toFixed(4)})`);
          g.addColorStop(1, `rgba(${l.col},0)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = l.w;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
          ctx.stroke();
        }

        // Тонка сніжна пилюка вздовж самого шлейфу
        for (const sp of tr.specks) {
          const px = evalCubic(sx, c1x, c2x, ex, sp.t);
          const py = evalCubic(sy, c1y, c2y, ey, sp.t) + sp.offsetY;
          ctx.fillStyle = `rgba(224,242,254,${sp.alpha * (0.65 + 0.35 * Math.sin(timeSec * 2 + sp.t * 10 + tr.phase))})`;
          ctx.beginPath();
          ctx.arc(px, py, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. Різні шари сніжинок
      for (const f of flakes) {
        const sway = Math.sin(timeSec * 1.05 + f.phase) * (f.layer === 2 ? 14 : 9);
        f.x += (f.driftX * windWave + sway) * dt;
        f.y += f.speedY * (0.9 + windWave * 0.12) * dt;
        f.rot += f.rotSpeed * dt;

        if (f.y > height + f.r * 2 + 8) {
          f.y = -f.r * 2 - Math.random() * 20;
          f.x = Math.random() * (width + 120) - 60;
        }
        if (f.x > width + f.r * 2 + 40) {
          f.x = -f.r * 2 - 20;
        } else if (f.x < -f.r * 2 - 40) {
          f.x = width + f.r * 2 + 20;
        }

        if (f.crystal) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.strokeStyle = f.tint;
          ctx.globalAlpha = f.opacity;
          ctx.lineWidth = 1.05;
          drawMiniCrystal(ctx, f.r);
          ctx.restore();
        } else if (f.layer === 2) {
          const bg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
          bg.addColorStop(0, `rgba(224,242,254,${f.opacity})`);
          bg.addColorStop(0.45, `rgba(186,230,253,${f.opacity * 0.48})`);
          bg.addColorStop(1, 'rgba(186,230,253,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = f.opacity;
          ctx.fillStyle = f.tint;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const handleResize = () => {
      resize();
      if (prefersReduced) drawFrame(0, 0);
    };

    if (prefersReduced) {
      drawFrame(0, 0);
      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }

    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      drawFrame((now - startTs) / 1000, dt);
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', handleResize);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes winter-sway {
          0%, 100% { transform: rotate(-2.4deg); }
          50% { transform: rotate(2.4deg); }
        }
        @keyframes winter-sway-alt {
          0%, 100% { transform: rotate(2.2deg); }
          50% { transform: rotate(-2.2deg); }
        }
        @keyframes winter-twinkle {
          0%, 100% { opacity: 0.35; transform: scale(0.86); }
          50% { opacity: 1; transform: scale(1.18); }
        }
        @keyframes winter-ribbon-breathe {
          0%, 100% { opacity: 0.88; }
          50% { opacity: 1; }
        }
        @keyframes winter-ribbon-flow {
          0% { stroke-dashoffset: 60; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes winter-star-pulse {
          0%, 100% { opacity: 0.92; transform: scale(0.96); }
          50% { opacity: 1; transform: scale(1.07); }
        }
        @keyframes winter-ground-mist {
          0% { transform: translate3d(-16%, 0, 0); }
          100% { transform: translate3d(16%, 0, 0); }
        }
        .winter-ornament-sway {
          transform-origin: top center;
          animation: winter-sway 5.2s ease-in-out infinite;
        }
        .winter-ornament-sway-alt {
          transform-origin: top center;
          animation: winter-sway-alt 6.1s ease-in-out infinite;
        }
        .winter-svg-twinkle {
          transform-box: fill-box;
          transform-origin: center;
          animation: winter-twinkle 3.2s ease-in-out infinite;
        }
        .winter-dot-twinkle {
          animation: winter-twinkle 3.4s ease-in-out infinite;
        }
        .winter-tree-star {
          transform-box: fill-box;
          transform-origin: center;
          animation: winter-star-pulse 3.6s ease-in-out infinite;
        }
        .winter-ground-mist-layer {
          animation: winter-ground-mist 18s ease-in-out infinite alternate;
        }
        /* Календар: до 1619px стоїть під правою карткою, від 1620px — фіксовано збоку */
        .winter-tree-slot-calendar {
          display: none;
          pointer-events: none;
          user-select: none;
        }
        @media (min-width: 1280px) {
          .winter-tree-slot-calendar {
            display: flex;
            justify-content: center;
            margin-top: auto;
            padding-top: 2rem;
          }
          .winter-tree-slot-calendar > svg {
            width: min(100%, 265px);
            max-height: 50vh;
            height: auto;
          }
        }
        /* Тімлідська: до 1619px схована */
        .winter-tree-slot-admin {
          display: none;
          pointer-events: none;
          user-select: none;
        }
        /* Єдиний збільшений розмір і точна позиція для обох розділів на широких екранах */
        @media (min-width: 1620px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin {
            display: flex;
            position: fixed;
            right: 10px;
            bottom: 46px;
            margin-top: 0;
            padding-top: 0;
            z-index: 32;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg {
            width: 245px;
            max-height: 56vh;
            height: auto;
          }
        }
        @media (min-width: 1780px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin {
            right: 16px;
            bottom: 46px;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg {
            width: 288px;
            max-height: 60vh;
          }
        }
        @media (min-width: 1920px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin {
            right: 24px;
            bottom: 46px;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg {
            width: 326px;
            max-height: 64vh;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .winter-ornament-sway,
          .winter-ornament-sway-alt,
          .winter-svg-twinkle,
          .winter-dot-twinkle,
          .winter-tree-star,
          .winter-ribbon-anim,
          .winter-ground-mist-layer {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 68% 42% at 50% 0%, rgba(34, 211, 238, 0.08) 0%, transparent 72%), radial-gradient(ellipse 46% 45% at 8% 85%, rgba(99, 102, 241, 0.06) 0%, transparent 70%), radial-gradient(ellipse 52% 48% at 92% 76%, rgba(56, 189, 248, 0.09) 0%, transparent 70%)',
        }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </>
  );
}

/* ============================================================================
 *  СВІТЛИЙ ОКСАМИТОВИЙ 3D-СНІГОВИЙ НАМЕТ НАД ФУТЕРОМ (без сніговика і бурульок)
 * ========================================================================== */

export function WinterSnowBank() {
  const uid = useId().replace(/:/g, '');
  const backGradId = `bankBack-${uid}`;
  const midGradId = `bankMid-${uid}`;
  const frontGradId = `bankFront-${uid}`;
  const rimGlowId = `bankRim-${uid}`;
  const softShadowId = `bankGlow-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute bottom-full inset-x-0 h-[92px] overflow-visible z-20 -mb-px"
    >
      {/* Низова м'яка поземка над гребенем снігу */}
      <div className="absolute inset-x-0 bottom-0 h-[112px] overflow-hidden">
        <div
          className="winter-ground-mist-layer absolute bottom-[12px] -left-[18%] w-[136%] h-[74px] blur-[18px]"
          style={{
            background:
              'radial-gradient(ellipse 28% 80% at 16% 90%, rgba(224,242,254,0.28) 0%, transparent 74%), radial-gradient(ellipse 34% 85% at 54% 92%, rgba(186,230,253,0.22) 0%, transparent 72%), radial-gradient(ellipse 24% 80% at 88% 88%, rgba(165,243,252,0.34) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Плавне світлове відбиття від ялинки праворуч */}
      <div
        className="hidden xl:block absolute bottom-[8px] right-[-10px] w-[360px] h-[95px] rounded-full blur-[26px]"
        style={{
          background:
            'radial-gradient(ellipse 55% 48% at 52% 68%, rgba(186, 230, 253, 0.45) 0%, rgba(103, 232, 249, 0.2) 45%, transparent 76%)',
        }}
      />

      <svg
        viewBox="0 0 1440 92"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[92px]"
      >
        <defs>
          <linearGradient id={backGradId} x1="0" y1="8" x2="0" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#eff8ff" stopOpacity="0.62" />
            <stop offset="42%" stopColor="#9ec4e3" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#587ca1" stopOpacity="0.52" />
          </linearGradient>
          <linearGradient id={midGradId} x1="0" y1="20" x2="0" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fcff" stopOpacity="0.96" />
            <stop offset="34%" stopColor="#d2e6f7" stopOpacity="0.92" />
            <stop offset="76%" stopColor="#95b8d9" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#6c92b8" stopOpacity="0.94" />
          </linearGradient>
          <linearGradient id={frontGradId} x1="0" y1="26" x2="0" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor="#edf6fe" />
            <stop offset="68%" stopColor="#bad7f0" />
            <stop offset="100%" stopColor="#7fa5c9" />
          </linearGradient>
          <linearGradient id={rimGlowId} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="30%" stopColor="#e0f2fe" stopOpacity="0.95" />
            <stop offset="62%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="88%" stopColor="#ecfeff" stopOpacity="1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
          </linearGradient>
          <filter id={softShadowId} x="-2%" y="-25%" width="104%" height="145%">
            <feDropShadow dx="0" dy="-4" stdDeviation="5" floodColor="#bae6fd" floodOpacity="0.34" />
          </filter>
        </defs>

        {/* 1. Дальній ніжний шар кучугур */}
        <path
          d="M0 92 L0 42 C110 24, 215 30, 345 50 C475 70, 585 32, 715 34 C845 36, 945 56, 1085 40 C1205 26, 1295 16, 1375 24 C1412 28, 1430 34, 1440 38 L1440 92 Z"
          fill={`url(#${backGradId})`}
        />

        {/* 2. Середній світлий об'ємний пагорб */}
        <path
          d="M0 92 L0 48 C88 32, 178 28, 285 48 C395 68, 505 58, 615 40 C725 22, 825 56, 935 46 C1045 36, 1140 28, 1238 38 C1312 46, 1358 24, 1440 34 L1440 92 Z"
          fill={`url(#${midGradId})`}
        />
        <path
          d="M0 48 C88 32, 178 28, 285 48 C395 68, 505 58, 615 40 C725 22, 825 56, 935 46 C1045 36, 1140 28, 1238 38 C1312 46, 1358 24, 1440 34"
          stroke="#ffffff"
          strokeOpacity="0.58"
          strokeWidth="1.6"
          fill="none"
        />

        {/* 3. Передній оксамитовий 3D-шар із підйомом під ялинкою праворуч */}
        <g filter={`url(#${softShadowId})`}>
          <path
            d="M0 92 L0 56 C92 40, 185 38, 295 56 C410 74, 515 62, 625 46 C735 30, 845 64, 965 56 C1075 48, 1165 36, 1265 40 C1338 43, 1388 32, 1440 42 L1440 92 Z"
            fill={`url(#${frontGradId})`}
          />
          <path
            d="M0 56 C92 40, 185 38, 295 56 C410 74, 515 62, 625 46 C735 30, 845 64, 965 56 C1075 48, 1165 36, 1265 40 C1338 43, 1388 32, 1440 42"
            stroke={`url(#${rimGlowId})`}
            strokeWidth="2.2"
            fill="none"
          />
        </g>
      </svg>

      {/* Кришталеві мерехтливі точки на поверхні снігу */}
      {BANK_SPARKLES.map((s, idx) => (
        <span
          key={idx}
          className="winter-dot-twinkle absolute rounded-full bg-white"
          style={{
            left: s.left,
            bottom: s.bottom,
            width: s.size,
            height: s.size,
            animationDelay: s.delay,
            boxShadow: '0 0 6px rgba(224, 242, 254, 0.95)',
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================================
 *  СВІТЛОВА СПІРАЛЬНА ЯЛИНКА (1 в 1 за референсом, єдиний більший розмір)
 * ========================================================================== */

export function GlowingWinterTree({ placement = 'calendar' }: { placement?: 'calendar' | 'admin' }) {
  const uid = useId().replace(/:/g, '');
  const coneFillId = `treeCone-${uid}`;
  const coneGlowId = `treeConeGlow-${uid}`;
  const ribbonFrontId = `treeRibFront-${uid}`;
  const ribbonBackId = `treeRibBack-${uid}`;
  const ribbonThinId = `treeRibThin-${uid}`;
  const starHaloId = `treeStarHalo-${uid}`;
  const basePoolId = `treeBasePool-${uid}`;
  const trunkId = `treeTrunk-${uid}`;
  const auraFilterId = `treeAura-${uid}`;
  const wideGlowId = `treeWideGlow-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={placement === 'admin' ? 'winter-tree-slot-admin' : 'winter-tree-slot-calendar'}
    >
      <svg
        viewBox="0 0 320 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* М'яке внутрішнє сяйво конуса ялинки */}
          <linearGradient id={coneFillId} x1="160" y1="62" x2="160" y2="375" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.16" />
            <stop offset="35%" stopColor="#7dd3fc" stopOpacity="0.14" />
            <stop offset="72%" stopColor="#67e8f9" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.18" />
          </linearGradient>
          <radialGradient id={coneGlowId} cx="50%" cy="74%" r="48%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </radialGradient>
          {/* Градієнти неонової спіралі */}
          <linearGradient id={ribbonFrontId} x1="40" y1="74" x2="285" y2="365" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="28%" stopColor="#67e8f9" />
            <stop offset="60%" stopColor="#c4b5fd" />
            <stop offset="85%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
          <linearGradient id={ribbonBackId} x1="270" y1="80" x2="50" y2="355" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.42" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id={ribbonThinId} x1="265" y1="85" x2="55" y2="365" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#d8b4fe" stopOpacity="0.86" />
          </linearGradient>
          <linearGradient id={trunkId} x1="146" y1="352" x2="174" y2="408" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#475569" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#334155" stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id={starHaloId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.75" />
            <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={basePoolId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="32%" stopColor="#a5f3fc" stopOpacity="0.52" />
            <stop offset="68%" stopColor="#6366f1" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
          <filter id={auraFilterId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id={wideGlowId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="9.5" />
          </filter>
        </defs>

        {/* Світловий ореол прямо під стовбуром на снігу */}
        <ellipse cx="160" cy="404" rx="118" ry="26" fill={`url(#${basePoolId})`} />

        {/* Стовбур ялинки з легким неоновим контуром */}
        <path
          d="M150 356 L170 356 L175 404 Q160 409 145 404 Z"
          fill={`url(#${trunkId})`}
          stroke="#bae6fd"
          strokeWidth="0.6"
          strokeOpacity="0.45"
        />

        {/* Задні напівпрозорі витки спіралі (глибина 3D) */}
        <g strokeLinecap="round" fill="none">
          {MAIN_HELIX.backPaths.map((d, idx) => (
            <path key={`mb-${idx}`} d={d} stroke={`url(#${ribbonBackId})`} strokeWidth="4.2" opacity="0.52" />
          ))}
          {ACCENT_HELIX.backPaths.map((d, idx) => (
            <path key={`ab-${idx}`} d={d} stroke="#a5f3fc" strokeWidth="1.5" opacity="0.26" />
          ))}
        </g>

        {/* М'який засніжений світловий конус усередині ялинки */}
        <path
          d="M160 66 L278 360 Q160 390 42 360 Z"
          fill={`url(#${coneFillId})`}
        />
        <ellipse cx="160" cy="296" rx="114" ry="86" fill={`url(#${coneGlowId})`} />

        {/* Внутрішні крихітні іскри всередині конуса */}
        {INNER_CONE_SPARKLES.map((s, idx) => (
          <circle
            key={`in-${idx}`}
            className="winter-svg-twinkle"
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={s.color}
            style={{
              animationDelay: `${s.delay}s`,
              filter: `drop-shadow(0 0 3px ${s.color})`,
            }}
          />
        ))}

        {/* Широка розмита неонова аура передньої спіралі */}
        <g filter={`url(#${wideGlowId})`} strokeLinecap="round" fill="none" opacity="0.62">
          {MAIN_HELIX.frontPaths.map((d, idx) => (
            <path key={`fw-${idx}`} d={d} stroke={`url(#${ribbonFrontId})`} strokeWidth="9.5" />
          ))}
        </g>

        {/* Основна передня спіраль (яскравий неон + біла серцевина) */}
        <g
          filter={`url(#${auraFilterId})`}
          className="winter-ribbon-anim"
          strokeLinecap="round"
          fill="none"
          style={{ animation: 'winter-ribbon-breathe 4.4s ease-in-out infinite' }}
        >
          {MAIN_HELIX.frontPaths.map((d, idx) => (
            <path key={`ff-${idx}`} d={d} stroke={`url(#${ribbonFrontId})`} strokeWidth="4.6" />
          ))}
          {ACCENT_HELIX.frontPaths.map((d, idx) => (
            <path key={`af-${idx}`} d={d} stroke={`url(#${ribbonThinId})`} strokeWidth="1.75" opacity="0.9" />
          ))}
        </g>

        {/* Чітка сліпуче-біла центральна жила та біжучий вогник */}
        <g strokeLinecap="round" fill="none">
          {MAIN_HELIX.frontPaths.map((d, idx) => (
            <path key={`fc-${idx}`} d={d} stroke="#ffffff" strokeWidth="1.65" opacity="0.88" />
          ))}
          {ACCENT_HELIX.frontPaths.map((d, idx) => (
            <path
              key={`aflow-${idx}`}
              className="winter-ribbon-anim"
              d={d}
              stroke="#ffffff"
              strokeWidth="1.4"
              strokeDasharray="12 48"
              opacity="0.78"
              style={{ animation: 'winter-ribbon-flow 4.4s linear infinite' }}
            />
          ))}
        </g>

        {/* Гірлянда з вогників та чотирипроменевих іскор по витках */}
        {MAIN_HELIX.lights.map((s, idx) =>
          s.star ? (
            <path
              key={`ml-${idx}`}
              className="winter-svg-twinkle"
              d={`M${s.x} ${s.y - s.r * 2.1} L${s.x + s.r * 0.45} ${s.y - s.r * 0.45} L${s.x + s.r * 2.1} ${s.y} L${s.x + s.r * 0.45} ${s.y + s.r * 0.45} L${s.x} ${s.y + s.r * 2.1} L${s.x - s.r * 0.45} ${s.y + s.r * 0.45} L${s.x - s.r * 2.1} ${s.y} L${s.x - s.r * 0.45} ${s.y - s.r * 0.45} Z`}
              fill={s.color}
              style={{
                animationDelay: `${s.delay}s`,
                filter: `drop-shadow(0 0 4px ${s.color})`,
              }}
            />
          ) : (
            <circle
              key={`ml-${idx}`}
              className="winter-svg-twinkle"
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={s.color}
              style={{
                animationDelay: `${s.delay}s`,
                filter: `drop-shadow(0 0 4px ${s.color})`,
              }}
            />
          )
        )}

        {/* Верхня зірка (восьмипроменевий спалах) */}
        <circle cx="160" cy="48" r="42" fill={`url(#${starHaloId})`} />
        <g className="winter-tree-star">
          <path
            d="M160 10 L163.8 44.2 L198 48 L163.8 51.8 L160 86 L156.2 51.8 L122 48 L156.2 44.2 Z"
            fill="#e0f2fe"
            style={{ filter: 'drop-shadow(0 0 10px rgba(103, 232, 249, 0.96))' }}
          />
          <path
            d="M141 29 L160 44.6 L179 29 L163.4 48 L179 67 L160 51.4 L141 67 L156.6 48 Z"
            fill="#bae6fd"
            opacity="0.88"
          />
          <path
            d="M160 22 L162.8 45.2 L186 48 L162.8 50.8 L160 74 L157.2 50.8 L134 48 L157.2 45.2 Z"
            fill="#ffffff"
          />
          <circle cx="160" cy="48" r="4.5" fill="#ffffff" />
        </g>
      </svg>
    </div>
  );
}

/* ============================================================================
 *  ІНІЙ ПО КУТАХ + УНІКАЛЬНІ НОВОРІЧНІ ІГРАШКИ (ДЛЯ КАЛЕНДАРЯ ТА ТІМЛІДСЬКОЇ)
 * ========================================================================== */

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
        <path d="M11 12 L19 10" />
        <path d="M14 16 L10 25" />
        <path d="M22 21 L29 17" />
        <path d="M1 12 C6 22, 10 34, 8 46" />
        <path d="M6 27 L15 31" />
        <path d="M26 2 C38 9, 54 11, 78 4" />
        <path d="M44 8 L50 16" />
        <path d="M60 8 L66 13" />
      </g>
      <g fill="#f0f9ff" opacity="0.78">
        <circle cx="19" cy="10" r="1.05" />
        <circle cx="34" cy="26" r="1.2" />
        <circle cx="10" cy="25" r="0.9" />
        <circle cx="8" cy="46" r="1" />
        <circle cx="50" cy="16" r="1.05" />
        <circle cx="78" cy="4" r="1.15" />
      </g>
    </svg>
  );
}

export type FrostedVariant =
  | 'balanceLeft'
  | 'balanceRight'
  | 'calendar'
  | 'form'
  | 'myRequests'
  | 'leads'
  | 'whitelist'
  | 'employees'
  | 'requests';

export function FrostedCardOverlay({
  variant,
  hangBottom = false,
}: {
  variant: FrostedVariant;
  hangBottom?: boolean;
}) {
  const isWide = variant === 'calendar' || variant === 'employees' || variant === 'requests';

  return (
    <>
      {/* Чіткий іній, крижана верхня грань та морозні візерунки в кутах */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0"
        style={{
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

      {/* balanceLeft / leads */}
      {(variant === 'balanceLeft' || variant === 'leads') && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3 z-10">
          <div className="winter-ornament-sway flex flex-col items-center">
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <GingerbreadManOrnament size={22} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.5s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/70 to-cyan-200/35" />
            <SnowflakeCrystalA size={18} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.7s' }}>
            <div className="w-px h-9 bg-gradient-to-b from-cyan-100/60 to-white/30" />
            <BellOrnament size={18} />
          </div>
        </div>
      )}

      {/* balanceRight / whitelist */}
      {(variant === 'balanceRight' || variant === 'whitelist') && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3.5 z-10">
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.8s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/75 to-white/35" />
            <CandyCaneOrnament size={16} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.0s' }}>
            <div className="w-px h-8 bg-gradient-to-b from-cyan-100/70 to-cyan-200/35" />
            <SnowflakeStarB size={18} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-3.1s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/70 to-purple-200/35" />
            <MittenOrnament size={19} />
          </div>
        </div>
      )}

      {/* employees: акуратні підвіски у вільному правому полі над шапкою таблиці */}
      {variant === 'employees' && (
        <div aria-hidden="true" className="pointer-events-none select-none hidden sm:flex items-start gap-3.5 absolute top-0 right-6 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.9s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/75 to-white/35" />
            <NorthStarOrnament size={16} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.8s' }}>
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/70 to-cyan-200/35" />
            <SnowflakeLaceC size={19} />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.6s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/70 to-white/35" />
            <DiamondBaubleOrnament size={15} />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-purple-100/70 to-white/30" />
            <PatternedBaubleOrnament size={17} />
          </div>
        </div>
      )}

      {/* requests: кнопки зверху праворуч чисті, іграшки висять знизу картки */}
      {variant === 'requests' && (
        <div aria-hidden="true" className="pointer-events-none select-none flex items-start justify-between w-full px-6 absolute top-full left-0 z-10">
          <div className="flex items-start gap-3">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
              <div className="w-px h-4 bg-gradient-to-b from-cyan-200/75 to-white/35" />
              <VintageIcicleOrnament size={15} />
            </div>
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.5s' }}>
              <div className="w-px h-7 bg-gradient-to-b from-cyan-200/65 to-white/35" />
              <StockingOrnament size={18} />
            </div>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.2s' }}>
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/60 to-cyan-100/35" />
              <SnowflakeLaceC size={20} />
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/60 to-white/35" />
              <DiamondBaubleOrnament size={16} />
            </div>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
              <div className="w-px h-8 bg-gradient-to-b from-purple-200/60 to-purple-200/35" />
              <PatternedBaubleOrnament size={18} />
            </div>
          </div>
        </div>
      )}

      {/* calendar bottom-left */}
      {variant === 'calendar' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-200/75 to-white/35" />
            <VintageIcicleOrnament size={15} />
          </div>
        </div>
      )}

      {/* form top-right */}
      {variant === 'form' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-4 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <NorthStarOrnament size={16} />
          </div>
        </div>
      )}

      {hangBottom && (
        <div aria-hidden="true" className="pointer-events-none select-none hidden xl:flex items-start justify-between w-full px-6 absolute top-full left-0 z-10">
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.7s' }}>
              <div className="w-px h-8 bg-gradient-to-b from-cyan-200/65 to-white/35" />
              <StockingOrnament size={18} />
            </div>
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/60 to-cyan-100/35" />
              <SnowflakeLaceC size={21} />
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/60 to-white/35" />
              <DiamondBaubleOrnament size={16} />
            </div>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
              <div className="w-px h-8 bg-gradient-to-b from-purple-200/60 to-purple-200/35" />
              <PatternedBaubleOrnament size={18} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Автоматичний місток: прибирає сніг/бурульки в Тімлідській і переводить картки
 * на той самий іній та підвісні прикраси, що й у календарі (без правок в AdminDashboard.tsx).
 */
export function SnowCapOverlay({
  variant,
}: {
  variant: 'leads' | 'whitelist' | 'employees' | 'requests';
}) {
  return <FrostedCardOverlay variant={variant} />;
}