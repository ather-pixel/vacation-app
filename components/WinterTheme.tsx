'use client';

import React, { useEffect, useId, useRef } from 'react';

/* ============================================================================
 *  УТИЛІТИ (детермінований PRNG для чистої SSR-гідрації без помилок)
 * ========================================================================== */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================================
 *  ТИПИ ДЛЯ CANVAS-ЗАВІРЮХИ ТА ЯЛИНКИ
 * ========================================================================== */

interface CanvasFlake {
  x: number;
  y: number;
  r: number;
  layer: 0 | 1 | 2;
  speedY: number;
  driftX: number;
  turbFreq: number;
  turbAmp: number;
  phase: number;
  opacity: number;
  tint: string;
}

interface CrystalFlake {
  x: number;
  y: number;
  size: number;
  variant: 0 | 1 | 2;
  blurred: boolean;
  speedX: number;
  speedY: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  opacity: number;
  rot: number;
  rotSpeed: number;
}

interface WindGust {
  active: boolean;
  cooldown: number;
  age: number;
  duration: number;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  angle: number;
  length: number;
  baseWidth: number;
  curveAmp: number;
  curlFreq: number;
  turbSpeed: number;
  turbPhase: number;
  opacity: number;
  wispOffset: number;
  dust: { t: number; offset: number; r: number; alpha: number; phase: number }[];
}

interface SnowSparkleDot {
  left: string;
  bottom: string;
  size: number;
  delay: string;
}

interface RibbonSegment {
  d: string;
  color: string;
  glowColor: string;
  glowWidth: number;
  midWidth: number;
  coreWidth: number;
  opacity: number;
}

interface TreeParticle {
  x: number;
  y: number;
  r: number;
  color: string;
  opacity: number;
  delay: number;
}

interface TreeBokeh {
  x: number;
  y: number;
  r: number;
  fillId: 'cyan' | 'white' | 'violet';
  opacity: number;
  delay: number;
}

interface OrganicTreeData {
  mainFront: RibbonSegment[];
  mainBack: string[];
  accentFront: RibbonSegment[];
  accentBack: string[];
  fairyDust: TreeParticle[];
  bokehOrbs: TreeBokeh[];
  starFlares: TreeParticle[];
}

const BANK_SPARKLES: SnowSparkleDot[] = [
  { left: '3%', bottom: '30px', size: 2.0, delay: '0.4s' },
  { left: '10%', bottom: '50px', size: 2.4, delay: '1.8s' },
  { left: '18%', bottom: '42px', size: 2.0, delay: '0.9s' },
  { left: '27%', bottom: '28px', size: 2.2, delay: '2.3s' },
  { left: '39%', bottom: '34px', size: 2.0, delay: '1.1s' },
  { left: '53%', bottom: '26px', size: 2.3, delay: '0.6s' },
  { left: '66%', bottom: '36px', size: 2.2, delay: '2.1s' },
  { left: '76%', bottom: '32px', size: 2.6, delay: '1.4s' },
  { left: '81%', bottom: '46px', size: 2.8, delay: '0.2s' },
  { left: '85%', bottom: '58px', size: 2.6, delay: '2.6s' },
  { left: '88%', bottom: '62px', size: 3.1, delay: '0.8s' },
  { left: '91%', bottom: '56px', size: 2.8, delay: '1.6s' },
  { left: '94%', bottom: '48px', size: 2.4, delay: '0.5s' },
  { left: '97%', bottom: '38px', size: 2.2, delay: '2.2s' },
];

/* ============================================================================
 *  ОРГАНІЧНА НЕОНОВА СПІРАЛЬ ЯЛИНКИ
 * ========================================================================== */

function pickRibbonColors(t: number, sinTheta: number, isSecondary: boolean) {
  if (isSecondary) {
    if (t > 0.72 && sinTheta > 0.15) return { color: '#e879f9', glow: '#c084fc' };
    if (sinTheta < -0.25) return { color: '#c4b5fd', glow: '#8b5cf6' };
    return { color: '#a5f3fc', glow: '#38bdf8' };
  }
  if (t < 0.22) return { color: '#a5f3fc', glow: '#22d3ee' };
  if (t > 0.76 && sinTheta > 0.08) return { color: '#e879f9', glow: '#a855f7' };
  if (t > 0.56 && sinTheta > 0.42) return { color: '#c084fc', glow: '#9333ea' };
  if (t > 0.24 && t < 0.65 && sinTheta < -0.35) return { color: '#c4b5fd', glow: '#7c3aed' };
  if (sinTheta > 0.22 && t < 0.75) return { color: '#bae6fd', glow: '#38bdf8' };
  return { color: '#67e8f9', glow: '#06b6d4' };
}

function buildOrganicTreeData(): OrganicTreeData {
  const rand = mulberry32(20261226);
  const cx = 160;
  const yTop = 98;
  const height = 294;

  const sampleHelix = (
    t: number,
    turns: number,
    phaseOffset: number,
    radiusScale: number,
    tiltFactor: number
  ) => {
    const theta = t * turns * Math.PI * 2 + phaseOffset;
    const organicWave = 1 + 0.07 * Math.sin(theta * 1.15 + 0.6) + 0.03 * Math.cos(theta * 2.1);
    const rx = (6 + Math.pow(t, 0.91) * 124) * radiusScale * organicWave;
    const ry = (5 + Math.pow(t, 0.96) * 20) * radiusScale;
    const tiltY = tiltFactor * rx * Math.sin(theta + 0.25);
    const x = cx + rx * Math.sin(theta);
    const y = yTop + t * height + ry * Math.cos(theta) + tiltY;
    const z = Math.cos(theta);
    return { x, y, z, sinTheta: Math.sin(theta), rx };
  };

  const buildChain = (
    turns: number,
    phaseOffset: number,
    radiusScale: number,
    tiltFactor: number,
    isSecondary: boolean
  ) => {
    const steps = 340;
    const chunkLen = 12;
    const frontSegments: RibbonSegment[] = [];
    const backPaths: string[] = [];

    let curBack: { x: number; y: number }[] = [];
    let curFront: { x: number; y: number; t: number; sinTheta: number }[] = [];

    const flushFront = () => {
      if (curFront.length < 2) return;
      for (let start = 0; start < curFront.length - 1; start += chunkLen) {
        const end = Math.min(curFront.length - 1, start + chunkLen);
        const slice = curFront.slice(start, end + 1);
        const mid = slice[Math.floor(slice.length / 2)];
        const { color, glow } = pickRibbonColors(mid.t, mid.sinTheta, isSecondary);
        const d = slice
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ');
        const thicknessBoost = 0.8 + mid.t * 0.55;
        frontSegments.push({
          d,
          color,
          glowColor: glow,
          glowWidth: (isSecondary ? 5.6 : 10.2) * thicknessBoost,
          midWidth: (isSecondary ? 2.4 : 4.3) * thicknessBoost,
          coreWidth: (isSecondary ? 1.0 : 1.75) * thicknessBoost,
          opacity: isSecondary ? 0.78 : 0.96,
        });
      }
      curFront = [];
    };

    const flushBack = () => {
      if (curBack.length < 2) return;
      const d = curBack
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      backPaths.push(d);
      curBack = [];
    };

    let prevPt: { x: number; y: number; t: number; sinTheta: number } | null = null;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = sampleHelix(t, turns, phaseOffset, radiusScale, tiltFactor);
      const pt = { x: p.x, y: p.y, t, sinTheta: p.sinTheta };

      if (p.z >= 0) {
        if (curBack.length > 0) {
          curBack.push({ x: p.x, y: p.y });
          flushBack();
        }
        if (curFront.length === 0 && prevPt) curFront.push(prevPt);
        curFront.push(pt);
      } else {
        if (curFront.length > 0) {
          curFront.push(pt);
          flushFront();
        }
        if (curBack.length === 0 && prevPt) curBack.push({ x: prevPt.x, y: prevPt.y });
        curBack.push({ x: p.x, y: p.y });
      }
      prevPt = pt;
    }
    flushFront();
    flushBack();

    return { frontSegments, backPaths };
  };

  const main = buildChain(5.45, -1.1, 1.0, 0.145, false);
  const accent = buildChain(4.65, 1.85, 0.94, 0.115, true);

  const dustPalette = ['#ffffff', '#e0f2fe', '#67e8f9', '#a5f3fc', '#d8b4fe', '#f0abfc'];
  const fairyDust: TreeParticle[] = [];
  for (let i = 0; i < 145; i++) {
    const alongRibbon = i < 92;
    let x = cx;
    let y = yTop;
    if (alongRibbon) {
      const t = Math.pow(rand(), 0.88);
      const p = sampleHelix(t, 5.45, -1.1, 1.0, 0.145);
      const spread = 5 + t * 22;
      x = p.x + (rand() - 0.5) * spread;
      y = p.y + (rand() - 0.5) * (spread * 0.7);
    } else {
      const t = Math.pow(rand(), 0.72);
      const maxR = 8 + Math.pow(t, 0.92) * 116;
      x = cx + (rand() - 0.5) * 2 * maxR * 0.9;
      y = yTop + t * height + (rand() - 0.5) * 16;
    }
    fairyDust.push({
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      r: Number((0.65 + rand() * 1.45).toFixed(2)),
      color: dustPalette[Math.floor(rand() * dustPalette.length)],
      opacity: Number((0.45 + rand() * 0.55).toFixed(2)),
      delay: Number((rand() * 3.4).toFixed(2)),
    });
  }

  const bokehOrbs: TreeBokeh[] = [];
  const fills: ('cyan' | 'white' | 'violet')[] = ['cyan', 'white', 'cyan', 'violet', 'white'];
  for (let i = 0; i < 32; i++) {
    const t = 0.06 + Math.pow(rand(), 0.78) * 0.9;
    const maxR = 8 + Math.pow(t, 0.92) * 112;
    const x = cx + (rand() - 0.5) * 2 * maxR * 0.86;
    const y = yTop + t * height + (rand() - 0.5) * 14;
    bokehOrbs.push({
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      r: Number((3.6 + rand() * 5.8).toFixed(1)),
      fillId: fills[i % fills.length],
      opacity: Number((0.36 + rand() * 0.42).toFixed(2)),
      delay: Number((rand() * 3.8).toFixed(2)),
    });
  }

  const starFlares: TreeParticle[] = [
    { x: 102, y: 128, r: 5.4, color: '#e0f2fe', opacity: 0.95, delay: 0.4 },
    { x: 156, y: 104, r: 3.4, color: '#a5f3fc', opacity: 0.9, delay: 1.3 },
    { x: 132, y: 132, r: 3.2, color: '#ffffff', opacity: 0.92, delay: 2.0 },
    { x: 188, y: 164, r: 3.6, color: '#e0f2fe', opacity: 0.9, delay: 0.8 },
    { x: 112, y: 186, r: 3.9, color: '#c4b5fd', opacity: 0.92, delay: 1.7 },
    { x: 158, y: 210, r: 4.2, color: '#ffffff', opacity: 0.96, delay: 2.4 },
    { x: 222, y: 234, r: 4.0, color: '#e0f2fe', opacity: 0.92, delay: 0.2 },
    { x: 84, y: 248, r: 3.5, color: '#67e8f9', opacity: 0.88, delay: 1.5 },
    { x: 138, y: 274, r: 4.6, color: '#ffffff', opacity: 0.96, delay: 2.8 },
    { x: 196, y: 292, r: 3.6, color: '#a5f3fc', opacity: 0.9, delay: 1.0 },
    { x: 256, y: 282, r: 3.4, color: '#e0f2fe', opacity: 0.86, delay: 0.6 },
    { x: 102, y: 316, r: 4.4, color: '#e0f2fe', opacity: 0.95, delay: 1.9 },
    { x: 174, y: 330, r: 3.8, color: '#ffffff', opacity: 0.92, delay: 2.2 },
    { x: 238, y: 344, r: 4.2, color: '#f0abfc', opacity: 0.94, delay: 0.5 },
    { x: 46, y: 382, r: 4.9, color: '#e0f2fe', opacity: 0.96, delay: 1.1 },
    { x: 122, y: 374, r: 4.1, color: '#ffffff', opacity: 0.94, delay: 2.6 },
    { x: 204, y: 382, r: 3.6, color: '#a5f3fc', opacity: 0.9, delay: 1.4 },
    { x: 274, y: 368, r: 3.8, color: '#d8b4fe', opacity: 0.9, delay: 0.9 },
  ];

  return {
    mainFront: main.frontSegments,
    mainBack: main.backPaths,
    accentFront: accent.frontSegments,
    accentBack: accent.backPaths,
    fairyDust,
    bokehOrbs,
    starFlares,
  };
}

const TREE_DATA = buildOrganicTreeData();

/* ============================================================================
 *  ПІДВІСНІ ПРИКРАСИ (з точкою кріплення рівно на грані картки)
 * ========================================================================== */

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
  const gradId = `silverBauble-${uid}`;
  return (
    <svg width={size} height={size * 1.18} viewBox="0 0 22 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.45))' }}>
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="32%" stopColor="#e2e8f0" />
          <stop offset="68%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </radialGradient>
      </defs>
      <rect x="8.8" y="1" width="4.4" height="3.2" rx="0.9" fill="#cbd5e1" />
      <circle cx="11" cy="14" r="9.2" fill={`url(#${gradId})`} stroke="#e0f2fe" strokeWidth="0.45" strokeOpacity="0.55" />
      <ellipse cx="8" cy="10.2" rx="2.8" ry="1.8" transform="rotate(-25 8 10.2)" fill="#ffffff" opacity="0.65" />
      <g fill="#f8fafc" opacity="0.55">
        <circle cx="13.5" cy="12" r="0.6" />
        <circle cx="14.8" cy="15.5" r="0.7" />
        <circle cx="9.2" cy="17.2" r="0.6" />
        <circle cx="12.2" cy="18.6" r="0.5" />
        <circle cx="6.8" cy="14.8" r="0.55" />
      </g>
    </svg>
  );
}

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
 *  ФОНОВА ЗАВІРЮХА НА <canvas>:
 *  нечисленні хаотичні пориви з власним напрямком, вигином та циклом життя
 * ========================================================================== */

function createCrystalSprite(variant: 0 | 1 | 2, soft: boolean): HTMLCanvasElement {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;

  const cx = size / 2;
  const cy = size / 2;
  const R = 36;

  g.translate(cx, cy);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const drawShape = (strokeColor: string, lw: number) => {
    g.strokeStyle = strokeColor;
    g.lineWidth = lw;

    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);

      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -R);
      g.stroke();

      if (variant === 0) {
        const branches: [number, number, number][] = [
          [-R * 0.36, 9.5, 7],
          [-R * 0.62, 11.5, 9],
          [-R * 0.84, 6.2, 5.2],
        ];
        for (const [y, dx, dy] of branches) {
          g.beginPath();
          g.moveTo(-dx, y - dy);
          g.lineTo(0, y);
          g.lineTo(dx, y - dy);
          g.stroke();
        }
      } else if (variant === 1) {
        g.beginPath();
        g.moveTo(-8, -R * 0.56);
        g.lineTo(0, -R * 0.38);
        g.lineTo(8, -R * 0.56);
        g.moveTo(-11, -R * 0.82);
        g.lineTo(0, -R * 0.64);
        g.lineTo(11, -R * 0.82);
        g.moveTo(-4.5, -R * 0.96);
        g.lineTo(0, -R * 0.86);
        g.lineTo(4.5, -R * 0.96);
        g.stroke();
      } else {
        g.beginPath();
        g.moveTo(-9, -R * 0.78);
        g.lineTo(0, -R * 0.56);
        g.lineTo(9, -R * 0.78);
        g.moveTo(-6, -R * 0.52);
        g.lineTo(0, -R * 0.32);
        g.lineTo(6, -R * 0.52);
        g.stroke();
      }
      g.restore();
    }

    if (variant !== 0) {
      g.beginPath();
      const hr = variant === 1 ? 8 : 11;
      for (let i = 0; i <= 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * hr;
        const py = Math.sin(a) * hr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
  };

  if (soft) {
    drawShape('rgba(186, 230, 253, 0.12)', 11);
    drawShape('rgba(224, 242, 254, 0.2)', 6.5);
    drawShape('rgba(255, 255, 255, 0.38)', 3.2);
  } else {
    drawShape('rgba(186, 230, 253, 0.18)', 6.5);
    drawShape('rgba(224, 242, 254, 0.42)', 3.6);
    drawShape('rgba(255, 255, 255, 0.94)', 1.9);
  }

  return c;
}

function createBokehSprite(): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const rad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  rad.addColorStop(0, 'rgba(235, 246, 255, 0.92)');
  rad.addColorStop(0.35, 'rgba(210, 234, 255, 0.58)');
  rad.addColorStop(0.7, 'rgba(186, 230, 253, 0.18)');
  rad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, size, size);
  return c;
}

export function WinterBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const crispSprites = [
      createCrystalSprite(0, false),
      createCrystalSprite(1, false),
      createCrystalSprite(2, false),
    ];
    const softSprites = [
      createCrystalSprite(0, true),
      createCrystalSprite(1, true),
      createCrystalSprite(2, true),
    ];
    const bokehSprite = createBokehSprite();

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

    // Дрібні сніжинки + м'яке боке із власною хаотичною траєкторією кожної частинки
    const flakeCount = Math.min(115, Math.max(66, Math.floor(width / 15)));
    const palette = ['#ffffff', '#e0f2fe', '#bae6fd', '#d6f0ff'];
    const flakes: CanvasFlake[] = Array.from({ length: flakeCount }, (_, idx) => {
      const roll = (idx * 37) % 100;
      const layer: 0 | 1 | 2 = roll < 56 ? 0 : roll < 86 ? 1 : 2;
      const r =
        layer === 0
          ? 0.85 + Math.random() * 1.1
          : layer === 1
          ? 1.7 + Math.random() * 1.4
          : 7 + Math.random() * 13;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        layer,
        speedY: layer === 0 ? 12 + Math.random() * 16 : layer === 1 ? 22 + Math.random() * 24 : 30 + Math.random() * 22,
        driftX: (Math.random() - 0.35) * (layer === 0 ? 28 : layer === 1 ? 42 : 48),
        turbFreq: 0.45 + Math.random() * 1.25,
        turbAmp: 8 + Math.random() * (layer === 2 ? 24 : 18),
        phase: Math.random() * Math.PI * 2,
        opacity:
          layer === 0
            ? 0.25 + Math.random() * 0.28
            : layer === 1
            ? 0.34 + Math.random() * 0.34
            : 0.06 + Math.random() * 0.09,
        tint: palette[idx % palette.length],
      };
    });

    // Помітні ажурні сніжинки (10–14 шт — без перенасичення, різний розмір і обертання)
    const crystalCount = Math.min(14, Math.max(9, Math.floor(width / 135)));
    const crystals: CrystalFlake[] = Array.from({ length: crystalCount }, (_, i) => {
      const blurred = i % 3 === 1;
      const size = blurred ? 18 + Math.random() * 18 : 13 + Math.random() * 18;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        variant: (i % 3) as 0 | 1 | 2,
        blurred,
        speedX: (Math.random() - 0.3) * 34,
        speedY: 13 + Math.random() * 21,
        swayFreq: 0.38 + Math.random() * 0.68,
        swayAmp: 12 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        opacity: blurred ? 0.22 + Math.random() * 0.18 : 0.34 + Math.random() * 0.28,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.55,
      };
    });

    // Лише 3 автономні пориви хуртовини з різними кутами, напрямками й паузами!
    const createGust = (initialDelay: number, prewarm = false): WindGust => {
      const goingRight = Math.random() > 0.28; // переважно вітер зліва, але часто зустрічні пориви
      const angleBase = goingRight
        ? -0.58 + Math.random() * 0.96 // від -33° (вгору) до +22° (вниз)
        : Math.PI - 0.45 + Math.random() * 0.9; // зустрічний діагональний порив
      const speed = 26 + Math.random() * 38;
      const duration = 6.5 + Math.random() * 6.5;
      const length = 340 + Math.random() * 360;
      const curveSign = Math.random() > 0.5 ? 1 : -1;
      return {
        active: prewarm,
        cooldown: initialDelay,
        age: prewarm ? duration * (0.2 + Math.random() * 0.5) : 0,
        duration,
        startX: width * (0.05 + Math.random() * 0.9),
        startY: height * (0.1 + Math.random() * 0.8),
        vx: Math.cos(angleBase) * speed,
        vy: Math.sin(angleBase) * speed + (Math.random() - 0.5) * 14,
        angle: angleBase,
        length,
        baseWidth: 46 + Math.random() * 58,
        curveAmp: curveSign * (28 + Math.random() * 68),
        curlFreq: 0.75 + Math.random() * 1.15,
        turbSpeed: 0.45 + Math.random() * 0.8,
        turbPhase: Math.random() * Math.PI * 2,
        opacity: 0.042 + Math.random() * 0.036,
        wispOffset: (Math.random() - 0.5) * 26,
        dust: Array.from({ length: 14 }, () => ({
          t: 0.08 + Math.random() * 0.84,
          offset: (Math.random() - 0.5) * 58,
          r: 0.75 + Math.random() * 1.25,
          alpha: 0.16 + Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2,
        })),
      };
    };

    const gusts: WindGust[] = [
      createGust(0, true),
      createGust(1.8 + Math.random() * 2.2, false),
      createGust(4.2 + Math.random() * 3.5, false),
    ];

    // Плавне малювання завихреного пориву із природним звуженням на обох кінцях
    const drawChaoticGust = (g: WindGust, timeSec: number) => {
      const progress = g.age / g.duration;
      const env = Math.pow(Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI), 1.4);
      if (env <= 0.01) return;

      const cosA = Math.cos(g.angle);
      const sinA = Math.sin(g.angle);
      const nx = -sinA; // нормаль до напрямку вітру
      const ny = cosA;

      const segs = 18;
      const samplePoint = (t: number, lateralShift: number, phaseShift: number) => {
        const s = (t - 0.5) * g.length;
        // S-подібна природна хвиля + жива турбулентність у часі
        const curl =
          Math.sin(t * Math.PI * 2 * g.curlFreq + g.turbPhase + phaseShift) * g.curveAmp +
          Math.cos(t * Math.PI * 3.1 - timeSec * g.turbSpeed + g.turbPhase) * (g.curveAmp * 0.28);
        const totalN = curl + lateralShift;
        return {
          x: g.startX + cosA * s + nx * totalN,
          y: g.startY + sinA * s + ny * totalN,
        };
      };

      const drawTaperedPass = (lateralShift: number, phaseShift: number, widthMult: number, alphaMult: number) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          pts.push(samplePoint(i / segs, lateralShift, phaseShift));
        }
        ctx.lineCap = 'round';
        for (let i = 0; i < segs; i++) {
          const tm = (i + 0.5) / segs;
          const taper = Math.pow(Math.sin(tm * Math.PI), 1.15);
          const a = g.opacity * env * alphaMult * taper;
          if (a < 0.002) continue;
          ctx.strokeStyle = `rgba(218,239,255,${a.toFixed(4)})`;
          ctx.lineWidth = Math.max(1.5, g.baseWidth * widthMult * (0.28 + taper * 0.85));
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
          ctx.stroke();
        }
      };

      // Широка м'яка вуаль + зміщене розщеплене пасмо (без гострих струн!)
      drawTaperedPass(0, 0, 1.0, 0.72);
      drawTaperedPass(g.wispOffset, 0.7, 0.52, 0.56);

      // Розсіяна сніжна курява всередині самого вихору
      for (const sp of g.dust) {
        const p = samplePoint(sp.t, sp.offset + Math.sin(timeSec * 1.1 + sp.phase) * 8, 0);
        const tw = 0.55 + 0.45 * Math.sin(timeSec * 2.1 + sp.phase);
        const a = sp.alpha * env * tw;
        if (a < 0.01) continue;
        ctx.fillStyle = `rgba(224,242,254,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawFrame = (timeSec: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // Змінний у часі атмосферний вітер (плавно крутить і послаблюється)
      const globalWindX = 14 * Math.sin(timeSec * 0.14) + 9 * Math.cos(timeSec * 0.07 + 1.1);
      const globalWindY = 4 * Math.sin(timeSec * 0.19 + 0.5);

      // 1. Автономні хаотичні пориви хуртовини
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < gusts.length; i++) {
        const g = gusts[i];
        if (!g.active) {
          g.cooldown -= dt;
          if (g.cooldown <= 0) {
            gusts[i] = createGust(0, true);
            gusts[i].age = 0;
          }
          continue;
        }
        g.age += dt;
        g.startX += (g.vx + Math.sin(timeSec * 0.4 + g.turbPhase) * 14) * dt;
        g.startY += (g.vy + Math.cos(timeSec * 0.35 + g.turbPhase) * 10) * dt;

        drawChaoticGust(g, timeSec);

        if (g.age >= g.duration) {
          gusts[i] = createGust(1.6 + Math.random() * 3.8, false);
        }
      }
      ctx.restore();

      // 2. Снігові крупинки та боке з індивідуальною турбулентністю
      for (const f of flakes) {
        const swayX = Math.sin(timeSec * f.turbFreq + f.phase) * f.turbAmp;
        const eddyY = Math.cos(timeSec * (f.turbFreq * 0.7) + f.phase) * 5;
        f.x += (f.driftX + globalWindX * (f.layer === 0 ? 0.5 : 1) + swayX) * dt;
        f.y += Math.max(8, f.speedY + globalWindY + eddyY) * dt;

        if (f.y > height + f.r * 2 + 10) {
          f.y = -f.r * 2 - Math.random() * 26;
          f.x = Math.random() * width;
        }
        if (f.x > width + f.r * 2 + 30) f.x = -f.r * 2 - 15;
        else if (f.x < -f.r * 2 - 30) f.x = width + f.r * 2 + 15;

        if (f.layer === 2) {
          ctx.globalAlpha = f.opacity;
          ctx.drawImage(bokehSprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        } else {
          ctx.globalAlpha = f.opacity;
          ctx.fillStyle = f.tint;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Ажурні сніжинки (вільно кружляють у потоках повітря)
      for (const cr of crystals) {
        const swayX = Math.sin(timeSec * cr.swayFreq + cr.phase) * cr.swayAmp;
        cr.x += (cr.speedX + globalWindX * 0.85 + swayX) * dt;
        cr.y += cr.speedY * dt;
        cr.rot += cr.rotSpeed * dt;

        if (cr.y > height + cr.size) {
          cr.y = -cr.size - Math.random() * 40;
          cr.x = Math.random() * width;
        }
        if (cr.x > width + cr.size + 20) cr.x = -cr.size;
        else if (cr.x < -cr.size - 20) cr.x = width + cr.size;

        const sprite = cr.blurred ? softSprites[cr.variant] : crispSprites[cr.variant];
        ctx.save();
        ctx.globalAlpha = cr.opacity;
        ctx.translate(cr.x, cr.y);
        ctx.rotate(cr.rot);
        ctx.drawImage(sprite, -cr.size / 2, -cr.size / 2, cr.size, cr.size);
        ctx.restore();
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
      return () => window.removeEventListener('resize', handleResize);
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
          0%, 100% { opacity: 0.34; transform: scale(0.84); }
          50% { opacity: 1; transform: scale(1.18); }
        }
        @keyframes winter-ribbon-breathe {
          0%, 100% { opacity: 0.9; }
          50% { opacity: 1; }
        }
        @keyframes winter-star-pulse {
          0%, 100% { opacity: 0.92; transform: scale(0.96); }
          50% { opacity: 1; transform: scale(1.06); }
        }
        @keyframes winter-ground-mist {
          0% { transform: translate3d(-12%, 0, 0); }
          100% { transform: translate3d(12%, 0, 0); }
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
          animation: winter-ground-mist 22s ease-in-out infinite alternate;
        }
        /* Календар: до 1619px стоїть під правою карткою */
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
            width: min(100%, 260px);
            max-height: 52vh;
            height: auto;
          }
        }
        /* Тімлідська: до 1619px схована */
        .winter-tree-slot-admin {
          display: none;
          pointer-events: none;
          user-select: none;
        }
        /* Сторінка входу/реєстрації: видно вже з 1024px праворуч від форми */
        .winter-tree-slot-auth {
          display: none;
          pointer-events: none;
          user-select: none;
        }
        @media (min-width: 1024px) {
          .winter-tree-slot-auth {
            display: flex;
            position: fixed;
            right: 16px;
            bottom: 82px;
            z-index: 32;
          }
          .winter-tree-slot-auth > svg {
            width: 215px;
            max-height: 56vh;
            height: auto;
          }
        }
        @media (min-width: 1280px) {
          .winter-tree-slot-auth {
            right: 26px;
            bottom: 78px;
          }
          .winter-tree-slot-auth > svg {
            width: 255px;
            max-height: 60vh;
          }
        }
        /* Єдиний збільшений розмір і точна посадка на пагорбі для широких екранів */
        @media (min-width: 1620px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin,
          .winter-tree-slot-auth {
            display: flex;
            position: fixed;
            right: 10px;
            bottom: 79px;
            margin-top: 0;
            padding-top: 0;
            z-index: 32;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg,
          .winter-tree-slot-auth > svg {
            width: 245px;
            max-height: 58vh;
            height: auto;
          }
        }
        @media (min-width: 1780px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin,
          .winter-tree-slot-auth {
            right: 16px;
            bottom: 75px;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg,
          .winter-tree-slot-auth > svg {
            width: 286px;
            max-height: 62vh;
          }
        }
        @media (min-width: 1920px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin,
          .winter-tree-slot-auth {
            right: 22px;
            bottom: 72px;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg,
          .winter-tree-slot-auth > svg {
            width: 324px;
            max-height: 66vh;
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
            'radial-gradient(ellipse 68% 42% at 50% 0%, rgba(34, 211, 238, 0.085) 0%, transparent 72%), radial-gradient(ellipse 46% 45% at 8% 85%, rgba(99, 102, 241, 0.06) 0%, transparent 70%), radial-gradient(ellipse 52% 48% at 92% 76%, rgba(56, 189, 248, 0.1) 0%, transparent 70%)',
        }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </>
  );
}

/* ============================================================================
 *  ОБ'ЄМНИЙ 3D-СНІГОВИЙ НАМЕТ НАД ФУТЕРОМ (із глибоким рельєфом і тінями)
 * ========================================================================== */

export function WinterSnowBank() {
  const uid = useId().replace(/:/g, '');
  const backGradId = `bankBack-${uid}`;
  const midLeftGradId = `bankMidLeft-${uid}`;
  const heroHillId = `bankHero-${uid}`;
  const frontSweepId = `bankFront-${uid}`;
  const shadowFoldId = `bankFold-${uid}`;
  const valleyShadeId = `bankValley-${uid}`;
  const treeGlowId = `bankTreeGlow-${uid}`;
  const crestHighlightId = `bankCrest-${uid}`;
  const softBlurId = `bankBlur-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute bottom-full inset-x-0 h-[132px] overflow-visible z-20 -mb-px"
    >
      {/* Легка димка над снігом */}
      <div className="absolute inset-x-0 bottom-0 h-[150px] overflow-hidden">
        <div
          className="winter-ground-mist-layer absolute bottom-[18px] -left-[16%] w-[132%] h-[96px] blur-[22px]"
          style={{
            background:
              'radial-gradient(ellipse 28% 80% at 15% 88%, rgba(224,242,254,0.28) 0%, transparent 74%), radial-gradient(ellipse 32% 78% at 54% 92%, rgba(165,243,252,0.16) 0%, transparent 72%), radial-gradient(ellipse 28% 90% at 88% 82%, rgba(186,230,253,0.42) 0%, transparent 72%)',
          }}
        />
      </div>

      {/* М'яке світіння під ялинкою на правому пагорбі */}
      <div
        className="hidden lg:block absolute bottom-[26px] right-[-18px] w-[460px] h-[126px] rounded-full blur-[30px]"
        style={{
          background:
            'radial-gradient(ellipse 56% 52% at 56% 62%, rgba(240, 249, 255, 0.62) 0%, rgba(103, 232, 249, 0.28) 44%, transparent 78%)',
        }}
      />

      <svg
        viewBox="0 0 1440 132"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[132px]"
      >
        <defs>
          {/* Далекий прохолодний горизонт */}
          <linearGradient id={backGradId} x1="0" y1="36" x2="0" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d8e9f8" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#7da0c4" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#3f5d7d" stopOpacity="0.58" />
          </linearGradient>

          {/* Лівий об'ємний замет */}
          <linearGradient id={midLeftGradId} x1="120" y1="42" x2="360" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="28%" stopColor="#dcebf9" stopOpacity="0.94" />
            <stop offset="68%" stopColor="#8baecc" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#587b9e" stopOpacity="0.96" />
          </linearGradient>

          {/* Високий яскравий 3D-пагорб праворуч під ялинкою */}
          <radialGradient id={heroHillId} cx="68%" cy="18%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="26%" stopColor="#eef7ff" />
            <stop offset="58%" stopColor="#a7c7e2" />
            <stop offset="86%" stopColor="#6c8fb3" />
            <stop offset="100%" stopColor="#4c6b8c" />
          </radialGradient>

          {/* Передня гладка хвиля снігу по всій ширині */}
          <linearGradient id={frontSweepId} x1="0" y1="68" x2="0" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="24%" stopColor="#edf6fe" />
            <stop offset="60%" stopColor="#a8c6e0" />
            <stop offset="100%" stopColor="#6386ab" />
          </linearGradient>

          {/* Холодні діагональні тіні, що ліплять 3D-рельєф */}
          <linearGradient id={shadowFoldId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#476687" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#6588ad" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#dcebfb" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={valleyShadeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3c5a7a" stopOpacity="0.52" />
            <stop offset="65%" stopColor="#5b7ea1" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#b9d4ec" stopOpacity="0" />
          </linearGradient>

          {/* Яскравий рефлекс від ялинки на самому вершку схилу */}
          <radialGradient id={treeGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="40%" stopColor="#e0f7ff" stopOpacity="0.68" />
            <stop offset="78%" stopColor="#a5f3fc" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0" />
          </radialGradient>

          {/* Світіння крайки гребенів */}
          <linearGradient id={crestHighlightId} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="22%" stopColor="#dceefb" stopOpacity="0.78" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="86%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#ecfeff" stopOpacity="0.95" />
          </linearGradient>

          <filter id={softBlurId} x="-5%" y="-20%" width="110%" height="140%">
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        </defs>

        {/* 1. Дальній туманний рельєф */}
        <path
          d="M0 132 L0 64 C95 48, 225 56, 365 82 C485 104, 625 90, 775 76 C915 62, 1020 82, 1145 72 C1260 62, 1345 48, 1440 60 L1440 132 Z"
          fill={`url(#${backGradId})`}
        />

        {/* 2. Лівий об'ємний пагорб */}
        <path
          d="M0 132 L0 60 C85 52, 175 56, 275 74 C365 90, 445 102, 545 106 L545 132 Z"
          fill={`url(#${midLeftGradId})`}
        />
        {/* Тінь під лівим схилом */}
        <path
          d="M0 98 C90 78, 185 78, 295 96 C360 107, 410 116, 480 124 L0 132 Z"
          fill={`url(#${shadowFoldId})`}
          filter={`url(#${softBlurId})`}
          opacity="0.72"
        />

        {/* 3. Геройський 3D-пагорб праворуч під ялинкою */}
        <path
          d="M840 132 C945 112, 1030 92, 1120 74 C1195 59, 1255 54, 1315 58 C1372 62, 1412 68, 1440 72 L1440 132 Z"
          fill={`url(#${heroHillId})`}
        />
        {/* Глибока бічна тінь на лівому схилі правого пагорба */}
        <path
          d="M880 126 C975 108, 1065 88, 1158 84 C1198 82, 1218 98, 1145 114 C1050 128, 960 132, 880 132 Z"
          fill={`url(#${valleyShadeId})`}
          filter={`url(#${softBlurId})`}
        />

        {/* 4. Скульптурна передня хвиля по всій ширині */}
        <path
          d="M0 132 L0 74 C98 78, 210 70, 325 88 C435 106, 545 108, 665 92 C785 76, 895 88, 1015 86 C1115 84, 1195 62, 1285 62 C1352 62, 1404 70, 1440 76 L1440 132 Z"
          fill={`url(#${frontSweepId})`}
        />

        {/* 5. М'які перехресні тіньові западини для справжнього 3D-об'єму */}
        <path
          d="M160 132 C245 108, 355 96, 485 110 C560 118, 645 118, 745 106 C650 124, 530 132, 405 132 Z"
          fill={`url(#${shadowFoldId})`}
          filter={`url(#${softBlurId})`}
          opacity="0.82"
        />
        <path
          d="M685 132 C785 108, 895 94, 1045 102 C1125 106, 1195 118, 1270 132 Z"
          fill={`url(#${valleyShadeId})`}
          filter={`url(#${softBlurId})`}
          opacity="0.65"
        />
        {/* Яскрава світлова пляма від сяйва ялинки прямо на гребені */}
        <ellipse cx="1290" cy="68" rx="142" ry="30" fill={`url(#${treeGlowId})`} />

        {/* 6. Тонкий кристалічно-білий блік уздовж верхнього ребра */}
        <path
          d="M0 74 C98 78, 210 70, 325 88 C435 106, 545 108, 665 92 C785 76, 895 88, 1015 86 C1115 84, 1195 62, 1285 62 C1352 62, 1404 70, 1440 76"
          stroke={`url(#${crestHighlightId})`}
          strokeWidth="2.4"
          fill="none"
        />
        <path
          d="M0 60 C85 52, 175 56, 275 74"
          stroke="#ffffff"
          strokeOpacity="0.62"
          strokeWidth="1.6"
          fill="none"
        />
        <path
          d="M1135 72 C1210 56, 1265 54, 1325 58 C1375 62, 1412 68, 1440 72"
          stroke="#ffffff"
          strokeOpacity="0.88"
          strokeWidth="1.8"
          fill="none"
        />

        {/* 7. М'яка глибока синя тінь біля самої підніжки футера (дає відчуття маси й краю) */}
        <rect x="0" y="121" width="1440" height="11" fill="#4f7093" opacity="0.24" />
      </svg>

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
            boxShadow: '0 0 7px rgba(224, 242, 254, 0.98)',
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================================
 *  СВІТЛОВА ЯЛИНКА (календар, тімлідська та сторінка входу/реєстрації)
 * ========================================================================== */

export function GlowingWinterTree({
  placement = 'calendar',
}: {
  placement?: 'calendar' | 'admin' | 'auth';
}) {
  const uid = useId().replace(/:/g, '');
  const auraCoreId = `treeAuraCore-${uid}`;
  const auraLowId = `treeAuraLow-${uid}`;
  const auraNeckId = `treeAuraNeck-${uid}`;
  const bokehCyanId = `treeBokehCyan-${uid}`;
  const bokehWhiteId = `treeBokehWhite-${uid}`;
  const bokehVioletId = `treeBokehViolet-${uid}`;
  const starHaloId = `treeStarHalo-${uid}`;
  const basePoolId = `treeBasePool-${uid}`;
  const trunkId = `treeTrunk-${uid}`;
  const blurSoftId = `treeBlurSoft-${uid}`;
  const blurWideId = `treeBlurWide-${uid}`;

  const slotClass =
    placement === 'admin'
      ? 'winter-tree-slot-admin'
      : placement === 'auth'
      ? 'winter-tree-slot-auth'
      : 'winter-tree-slot-calendar';

  return (
    <div aria-hidden="true" className={slotClass}>
      <svg viewBox="0 0 320 460" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id={auraNeckId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.46" />
            <stop offset="48%" stopColor="#22d3ee" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={auraCoreId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.34" />
            <stop offset="42%" stopColor="#38bdf8" stopOpacity="0.2" />
            <stop offset="78%" stopColor="#6366f1" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#3b0764" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={auraLowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.36" />
            <stop offset="48%" stopColor="#818cf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={bokehCyanId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#67e8f9" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={bokehWhiteId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="36%" stopColor="#e0f2fe" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={bokehVioletId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fdf4ff" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#c084fc" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#7e22ce" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={trunkId} x1="138" y1="388" x2="182" y2="430" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="45%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <radialGradient id={starHaloId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="26%" stopColor="#a5f3fc" stopOpacity="0.76" />
            <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={basePoolId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="34%" stopColor="#a5f3fc" stopOpacity="0.52" />
            <stop offset="66%" stopColor="#818cf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
          <filter id={blurSoftId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
          <filter id={blurWideId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        <ellipse cx="160" cy="146" rx="44" ry="52" fill={`url(#${auraNeckId})`} />
        <ellipse cx="160" cy="248" rx="92" ry="96" fill={`url(#${auraCoreId})`} />
        <ellipse cx="160" cy="340" rx="132" ry="66" fill={`url(#${auraLowId})`} />

        {/* Світловий рефлекс і контактна тінь прямо під стовбуром на снігу */}
        <ellipse cx="160" cy="431" rx="118" ry="23" fill={`url(#${basePoolId})`} />
        <ellipse cx="160" cy="431" rx="36" ry="7" fill="#475569" opacity="0.34" />

        {/* Природний вигнутий темний стовбур */}
        <path
          d="M 150 388 C 149 405, 144 418, 134 429 Q 160 434 186 429 C 176 418, 171 405, 170 388 Z"
          fill={`url(#${trunkId})`}
        />
        <path d="M 150 390 C 149 405, 144 418, 134 429" stroke="#bae6fd" strokeWidth="0.9" strokeOpacity="0.48" fill="none" />
        <path d="M 170 390 C 171 405, 176 418, 186 429" stroke="#c4b5fd" strokeWidth="0.9" strokeOpacity="0.48" fill="none" />

        {/* Задні витки спіралі */}
        <g strokeLinecap="round" fill="none">
          {TREE_DATA.mainBack.map((d, idx) => (
            <path key={`mb-${idx}`} d={d} stroke="#818cf8" strokeWidth="3.2" opacity="0.34" />
          ))}
          {TREE_DATA.accentBack.map((d, idx) => (
            <path key={`ab-${idx}`} d={d} stroke="#67e8f9" strokeWidth="1.6" opacity="0.24" />
          ))}
        </g>

        {/* Боке всередині силуету */}
        <g>
          {TREE_DATA.bokehOrbs.map((b, idx) => {
            const fid =
              b.fillId === 'cyan' ? bokehCyanId : b.fillId === 'violet' ? bokehVioletId : bokehWhiteId;
            return (
              <circle
                key={`bk-${idx}`}
                className="winter-svg-twinkle"
                cx={b.x}
                cy={b.y}
                r={b.r}
                fill={`url(#${fid})`}
                style={{ opacity: b.opacity, animationDelay: `${b.delay}s` }}
              />
            );
          })}
        </g>

        {/* Широке неонове сяйво */}
        <g filter={`url(#${blurWideId})`} strokeLinecap="round" fill="none" opacity="0.62">
          {TREE_DATA.mainFront.map((seg, idx) => (
            <path key={`fw-${idx}`} d={seg.d} stroke={seg.glowColor} strokeWidth={seg.glowWidth} />
          ))}
          {TREE_DATA.accentFront.map((seg, idx) => (
            <path key={`aw-${idx}`} d={seg.d} stroke={seg.glowColor} strokeWidth={seg.glowWidth} />
          ))}
        </g>

        {/* Середній неон + біла серцевина */}
        <g
          className="winter-ribbon-anim"
          strokeLinecap="round"
          fill="none"
          style={{ animation: 'winter-ribbon-breathe 4.4s ease-in-out infinite' }}
        >
          <g filter={`url(#${blurSoftId})`}>
            {TREE_DATA.mainFront.map((seg, idx) => (
              <path key={`fm-${idx}`} d={seg.d} stroke={seg.color} strokeWidth={seg.midWidth} opacity={seg.opacity} />
            ))}
            {TREE_DATA.accentFront.map((seg, idx) => (
              <path key={`am-${idx}`} d={seg.d} stroke={seg.color} strokeWidth={seg.midWidth} opacity={seg.opacity} />
            ))}
          </g>
          {TREE_DATA.mainFront.map((seg, idx) => (
            <path key={`fc-${idx}`} d={seg.d} stroke="#ffffff" strokeWidth={seg.coreWidth} opacity="0.92" />
          ))}
          {TREE_DATA.accentFront.map((seg, idx) => (
            <path key={`ac-${idx}`} d={seg.d} stroke="#f8fafc" strokeWidth={seg.coreWidth} opacity="0.82" />
          ))}
        </g>

        {/* Зоряний пил */}
        {TREE_DATA.fairyDust.map((p, idx) => (
          <circle
            key={`fd-${idx}`}
            className="winter-svg-twinkle"
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={p.color}
            style={{ opacity: p.opacity, animationDelay: `${p.delay}s` }}
          />
        ))}

        {/* Гострі 4-променеві іскри */}
        {TREE_DATA.starFlares.map((s, idx) => (
          <g key={`sf-${idx}`} className="winter-svg-twinkle" style={{ animationDelay: `${s.delay}s` }}>
            <circle cx={s.x} cy={s.y} r={s.r * 1.45} fill={s.color} opacity="0.22" />
            <path
              d={`M${s.x} ${s.y - s.r * 2.2} L${s.x + s.r * 0.38} ${s.y - s.r * 0.38} L${s.x + s.r * 2.2} ${s.y} L${s.x + s.r * 0.38} ${s.y + s.r * 0.38} L${s.x} ${s.y + s.r * 2.2} L${s.x - s.r * 0.38} ${s.y + s.r * 0.38} L${s.x - s.r * 2.2} ${s.y} L${s.x - s.r * 0.38} ${s.y - s.r * 0.38} Z`}
              fill={s.color}
              opacity={s.opacity}
              style={{ filter: `drop-shadow(0 0 3px ${s.color})` }}
            />
          </g>
        ))}

        {/* Гранована 8-променева зірка */}
        <circle cx="160" cy="54" r="46" fill={`url(#${starHaloId})`} />
        <g className="winter-tree-star">
          <path d="M160 54 L138 30 L160 44 Z" fill="#e0f2fe" opacity="0.92" />
          <path d="M160 54 L138 30 L149 54 Z" fill="#7dd3fc" opacity="0.78" />
          <path d="M160 54 L182 30 L171 54 Z" fill="#e0f2fe" opacity="0.92" />
          <path d="M160 54 L182 30 L160 44 Z" fill="#7dd3fc" opacity="0.76" />
          <path d="M160 54 L182 78 L160 64 Z" fill="#bae6fd" opacity="0.88" />
          <path d="M160 54 L182 78 L171 54 Z" fill="#38bdf8" opacity="0.72" />
          <path d="M160 54 L138 78 L149 54 Z" fill="#bae6fd" opacity="0.88" />
          <path d="M160 54 L138 78 L160 64 Z" fill="#38bdf8" opacity="0.72" />

          <path d="M160 10 L160 54 L152.5 46.5 Z" fill="#ffffff" />
          <path d="M160 10 L167.5 46.5 L160 54 Z" fill="#7dd3fc" opacity="0.9" />
          <path d="M160 102 L160 54 L167.5 61.5 Z" fill="#bae6fd" />
          <path d="M160 102 L152.5 61.5 L160 54 Z" fill="#ffffff" opacity="0.95" />
          <path d="M116 54 L160 54 L152.5 46.5 Z" fill="#e0f2fe" />
          <path d="M116 54 L152.5 61.5 L160 54 Z" fill="#7dd3fc" opacity="0.88" />
          <path d="M204 54 L160 54 L167.5 61.5 Z" fill="#7dd3fc" opacity="0.9" />
          <path d="M204 54 L167.5 46.5 L160 54 Z" fill="#ffffff" />

          <circle cx="160" cy="54" r="6" fill="#ffffff" style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.98))' }} />
        </g>
      </svg>
    </div>
  );
}

/* ============================================================================
 *  ІНІЙ ПО КУТАХ + ПРИКРАСИ (margin: 0 гарантує посадку рівно на грань картки)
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
  | 'requests'
  | 'auth';

export function FrostedCardOverlay({
  variant,
  hangBottom = false,
}: {
  variant: FrostedVariant;
  hangBottom?: boolean;
}) {
  const isWide = variant === 'calendar' || variant === 'employees' || variant === 'requests';
  const radiusClass = variant === 'auth' ? 'rounded-3xl' : 'rounded-2xl';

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

      {/* balanceLeft / leads */}
      {(variant === 'balanceLeft' || variant === 'leads') && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3 z-10"
          style={{ margin: 0 }}
        >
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

      {/* balanceRight / whitelist */}
      {(variant === 'balanceRight' || variant === 'whitelist') && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3.5 z-10"
          style={{ margin: 0 }}
        >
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

      {/* employees */}
      {variant === 'employees' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:flex items-start gap-3.5 absolute top-0 right-6 z-10"
          style={{ margin: 0 }}
        >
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

      {/* requests: примусовий margin: 0 ігнорує space-y-* на батьківському блоці */}
      {variant === 'requests' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:flex items-start gap-5 absolute top-0 left-[44%] -translate-x-1/2 z-10"
          style={{ margin: 0 }}
        >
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

      {/* auth: компактні прикраси зверху (не перекривають вкладки) + срібні/фіолетові кульки під карткою */}
      {variant === 'auth' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 left-7 flex items-start gap-2.5 z-10"
            style={{ margin: 0 }}
          >
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
              <StringMountPin />
              <div className="w-px h-2 bg-gradient-to-b from-cyan-100/90 to-white/45" />
              <NorthStarOrnament size={14} />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 right-7 flex items-start gap-2.5 z-10"
            style={{ margin: 0 }}
          >
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.6s' }}>
              <StringMountPin />
              <div className="w-px h-2.5 bg-gradient-to-b from-cyan-100/90 to-cyan-200/45" />
              <SnowflakeCrystalA size={15} />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none select-none flex items-start justify-between w-full px-7 absolute top-full left-0 z-10"
            style={{ margin: 0 }}
          >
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
              <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.7s' }}>
                <StringMountPin />
                <div className="w-px h-4 bg-gradient-to-b from-cyan-200/80 to-cyan-100/40" />
                <StockingOrnament size={16} />
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.8s' }}>
                <StringMountPin />
                <div className="w-px h-7 bg-gradient-to-b from-purple-200/80 to-white/40" />
                <PatternedBaubleOrnament size={17} />
              </div>
              <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.3s' }}>
                <StringMountPin />
                <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
                <SilverGlassBauble size={16} />
              </div>
            </div>
          </div>
        </>
      )}

      {/* calendar bottom-left */}
      {variant === 'calendar' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
            <VintageIcicleOrnament size={15} />
          </div>
        </div>
      )}

      {/* form top-right */}
      {variant === 'form' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-4 z-10"
          style={{ margin: 0 }}
        >
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/85 to-white/45" />
            <NorthStarOrnament size={16} />
          </div>
        </div>
      )}

      {hangBottom && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden xl:flex items-start justify-between w-full px-6 absolute top-full left-0 z-10"
          style={{ margin: 0 }}
        >
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.7s' }}>
              <StringMountPin />
              <div className="w-px h-8 bg-gradient-to-b from-cyan-200/80 to-white/40" />
              <StockingOrnament size={18} />
            </div>
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
              <StringMountPin />
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/75 to-cyan-100/40" />
              <SnowflakeLaceC size={21} />
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
              <StringMountPin />
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/75 to-white/40" />
              <DiamondBaubleOrnament size={16} />
            </div>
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

/**
 * Автоматичний місток для Тімлідської (без правок в AdminDashboard.tsx).
 */
export function SnowCapOverlay({
  variant,
}: {
  variant: 'leads' | 'whitelist' | 'employees' | 'requests';
}) {
  return <FrostedCardOverlay variant={variant} />;
}