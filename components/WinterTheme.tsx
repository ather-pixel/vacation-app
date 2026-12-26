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
  phase: number;
  opacity: number;
  rot: number;
  rotSpeed: number;
}

interface SilkMistRibbon {
  x: number;
  yRatio: number;
  length: number;
  slope: number;
  arch: number;
  width: number;
  speed: number;
  opacity: number;
  phase: number;
  wisps: { offsetY: number; wScale: number; aScale: number; tStart: number; tEnd: number }[];
  dust: { t: number; offsetY: number; r: number; alpha: number; driftPhase: number }[];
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
 *  ОРГАНІЧНА НЕОНОВА СПІРАЛЬ ЯЛИНКИ (максимально близька до референсу)
 * ========================================================================== */

function pickRibbonColors(t: number, sinTheta: number, isSecondary: boolean) {
  // На правих і лівих зовнішніх вигинах додаємо виразний фіолетово-бузковий відтінок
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

  // Основна стрічка (5.45 обертів, чіткий діагональний нахил) + вторинна повітряна петля
  const main = buildChain(5.45, -1.1, 1.0, 0.145, false);
  const accent = buildChain(4.65, 1.85, 0.94, 0.115, true);

  // Густий зоряний пил уздовж усієї спіралі (особливо густо біля верхівки)
  const dustPalette = ['#ffffff', '#e0f2fe', '#67e8f9', '#a5f3fc', '#d8b4fe', '#f0abfc'];
  const fairyDust: TreeParticle[] = [];
  for (let i = 0; i < 145; i++) {
    // Частина пилу тягнеться уздовж спіралі, частина утворює легкий об'єм всередині ялинки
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

  // М'які об'ємні боке-кульки всередині ялинки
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

  // Виразні 4-променеві спалахи-зірочки на вигинах і ззовні (як на референсі)
  const starFlares: TreeParticle[] = [
    { x: 102, y: 128, r: 5.4, color: '#e0f2fe', opacity: 0.95, delay: 0.4 }, // окрема зірочка зліва вгорі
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
    { x: 46, y: 382, r: 4.9, color: '#e0f2fe', opacity: 0.96, delay: 1.1 }, // спалах на лівому кінці петлі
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
 *  12 УНІКАЛЬНИХ ПІДВІСНИХ ПРИКРАС (із useId() та світлою точкою кріплення)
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
 *  широкі шовковисті потоки хуртовини + ажурні сніжинки + м'яке боке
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

      // Основний промінь
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -R);
      g.stroke();

      if (variant === 0) {
        // Класична ялинково-гілляста сніжинка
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
        // Ажурний кристал із подвійними крильцями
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
        // Геометричне мереживо з шестикутним центром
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

    // Витончений шестикутник у центрі для варіантів 1 і 2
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
    // М'яка розфокусована версія (сумісна з усіма браузерами без ctx.filter)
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

    // Пререндер ажурних сніжинок (3 види: чіткі й розмиті) + м'якого боке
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

    // Дрібні снігові крупинки + м'які розфокусовані боке-кола
    const flakeCount = Math.min(135, Math.max(76, Math.floor(width / 12)));
    const palette = ['#ffffff', '#e0f2fe', '#bae6fd', '#d6f0ff'];
    const flakes: CanvasFlake[] = Array.from({ length: flakeCount }, (_, idx) => {
      const roll = (idx * 37) % 100;
      const layer: 0 | 1 | 2 = roll < 52 ? 0 : roll < 82 ? 1 : 2;
      const r =
        layer === 0
          ? 0.9 + Math.random() * 1.15
          : layer === 1
          ? 1.9 + Math.random() * 1.5
          : 7 + Math.random() * 14;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        layer,
        speedY: layer === 0 ? 15 + Math.random() * 14 : layer === 1 ? 26 + Math.random() * 20 : 40 + Math.random() * 24,
        driftX: layer === 0 ? 18 + Math.random() * 14 : layer === 1 ? 28 + Math.random() * 18 : 38 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        opacity:
          layer === 0
            ? 0.28 + Math.random() * 0.28
            : layer === 1
            ? 0.36 + Math.random() * 0.34
            : 0.08 + Math.random() * 0.11,
        tint: palette[idx % palette.length],
      };
    });

    // Помітні ажурні 6-променеві сніжинки (різної величини та різкості, як на референсі)
    const crystalCount = Math.min(20, Math.max(12, Math.floor(width / 96)));
    const crystals: CrystalFlake[] = Array.from({ length: crystalCount }, (_, i) => {
      const blurred = i % 3 === 1;
      const size = blurred ? 18 + Math.random() * 18 : 13 + Math.random() * 18;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        variant: (i % 3) as 0 | 1 | 2,
        blurred,
        speedX: 22 + Math.random() * 20,
        speedY: 16 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
        opacity: blurred ? 0.26 + Math.random() * 0.2 : 0.36 + Math.random() * 0.32,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.42,
      };
    });

    // 6 широких шовковистих потоків завірюхи (БЕЗ гострої лінії-струни в центрі!)
    const yRatios = [0.18, 0.34, 0.5, 0.66, 0.8, 0.94];
    const ribbons: SilkMistRibbon[] = yRatios.map((yRatio, i) => {
      const length = 640 + (i % 3) * 210;
      return {
        x: (i / yRatios.length) * (width + 500) - 360,
        yRatio,
        length,
        slope: -(0.28 + (i % 3) * 0.065), // плавно вгору праворуч, як на референсі
        arch: (i % 2 === 0 ? -1 : 1) * (42 + (i % 3) * 20),
        width: 82 + (i % 3) * 32,
        speed: 28 + (i % 4) * 9,
        opacity: 0.042 + (i % 3) * 0.014,
        phase: i * 1.15,
        wisps: [
          { offsetY: -22, wScale: 0.28, aScale: 0.72, tStart: 0.06, tEnd: 0.86 },
          { offsetY: -8, wScale: 0.42, aScale: 0.92, tStart: 0.0, tEnd: 1.0 },
          { offsetY: 5, wScale: 0.16, aScale: 1.15, tStart: 0.1, tEnd: 0.92 },
          { offsetY: 16, wScale: 0.34, aScale: 0.68, tStart: 0.08, tEnd: 0.96 },
          { offsetY: 28, wScale: 0.22, aScale: 0.54, tStart: 0.18, tEnd: 0.88 },
        ],
        dust: Array.from({ length: 18 }, (_, k) => ({
          t: 0.08 + (k / 18) * 0.84,
          offsetY: ((k * 23) % 52) - 26,
          r: 0.85 + (k % 3) * 0.55,
          alpha: 0.24 + (k % 4) * 0.12,
          driftPhase: k * 0.9,
        })),
      };
    });

    const evalCubic = (p0: number, p1: number, p2: number, p3: number, t: number) => {
      const m = 1 - t;
      return m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3;
    };

    const drawRibbonCurve = (
      sx: number,
      sy: number,
      c1x: number,
      c1y: number,
      c2x: number,
      c2y: number,
      ex: number,
      ey: number,
      lineWidth: number,
      alpha: number
    ) => {
      const g = ctx.createLinearGradient(sx, sy, ex, ey);
      g.addColorStop(0, 'rgba(186,230,253,0)');
      g.addColorStop(0.22, `rgba(210,235,255,${(alpha * 0.55).toFixed(4)})`);
      g.addColorStop(0.5, `rgba(224,242,254,${alpha.toFixed(4)})`);
      g.addColorStop(0.78, `rgba(205,232,255,${(alpha * 0.58).toFixed(4)})`);
      g.addColorStop(1, 'rgba(186,230,253,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.stroke();
    };

    const drawFrame = (timeSec: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      const windGust = 0.78 + 0.28 * Math.sin(timeSec * 0.2) + 0.14 * Math.sin(timeSec * 0.09 + 1.2);

      // 1. Широкі повітряні шлейфи хуртовини (без жорстких ліній)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.lineCap = 'round';
      for (const tr of ribbons) {
        tr.x += tr.speed * windGust * dt;
        if (tr.x - tr.length * 0.2 > width + 220) {
          tr.x = -tr.length - 120;
        }

        const waveY = Math.sin(timeSec * 0.28 + tr.phase) * 18;
        const sx = tr.x;
        const sy = height * tr.yRatio + waveY;
        const ex = sx + tr.length;
        const ey = sy + tr.length * tr.slope;
        const c1x = sx + tr.length * 0.34;
        const c1y = sy + tr.length * tr.slope * 0.22 + tr.arch;
        const c2x = sx + tr.length * 0.68;
        const c2y = sy + tr.length * tr.slope * 0.76 - tr.arch * 0.72;

        // Загальна м'яка вуаль
        drawRibbonCurve(sx, sy, c1x, c1y, c2x, c2y, ex, ey, tr.width * 1.4, tr.opacity * 0.56);
        drawRibbonCurve(sx, sy, c1x, c1y, c2x, c2y, ex, ey, tr.width * 0.85, tr.opacity * 0.58);

        // Кілька м'яких розкиданих пасм усередині потоку (створюють текстуру завірюхи)
        for (const w of tr.wisps) {
          const wsx = sx + tr.length * w.tStart * 0.15;
          const wex = ex - tr.length * (1 - w.tEnd) * 0.15;
          drawRibbonCurve(
            wsx,
            sy + w.offsetY,
            c1x,
            c1y + w.offsetY * 0.9,
            c2x,
            c2y + w.offsetY * 1.1,
            wex,
            ey + w.offsetY,
            tr.width * w.wScale,
            tr.opacity * w.aScale
          );
        }

        // Тонка сніжна пилюка всередині самого повітряного потоку
        for (const sp of tr.dust) {
          const px = evalCubic(sx, c1x, c2x, ex, sp.t);
          const py = evalCubic(sy, c1y, c2y, ey, sp.t) + sp.offsetY + Math.sin(timeSec * 0.9 + sp.driftPhase) * 4;
          const twinkle = 0.6 + 0.4 * Math.sin(timeSec * 1.8 + sp.driftPhase);
          ctx.fillStyle = `rgba(224,242,254,${(sp.alpha * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. Дрібні крупинки та розмиті боке-кола переднього плану
      for (const f of flakes) {
        const sway = Math.sin(timeSec * 0.95 + f.phase) * (f.layer === 2 ? 12 : 8);
        f.x += (f.driftX * windGust + sway) * dt;
        f.y += f.speedY * (0.9 + windGust * 0.1) * dt;

        if (f.y > height + f.r * 2 + 10) {
          f.y = -f.r * 2 - Math.random() * 24;
          f.x = Math.random() * (width + 120) - 60;
        }
        if (f.x > width + f.r * 2 + 40) {
          f.x = -f.r * 2 - 20;
        }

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

      // 3. Помітні ажурні 6-променеві сніжинки (чіткі та розфокусовані)
      for (const cr of crystals) {
        const sway = Math.sin(timeSec * 0.72 + cr.phase) * 14;
        cr.x += (cr.speedX * windGust + sway) * dt;
        cr.y += cr.speedY * dt;
        cr.rot += cr.rotSpeed * dt;

        if (cr.y > height + cr.size) {
          cr.y = -cr.size - Math.random() * 40;
          cr.x = Math.random() * (width + 120) - 60;
        }
        if (cr.x > width + cr.size) {
          cr.x = -cr.size;
        }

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
        /* Єдиний збільшений розмір і точна позиція на широких екранах */
        @media (min-width: 1620px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin {
            display: flex;
            position: fixed;
            right: 8px;
            bottom: 44px;
            margin-top: 0;
            padding-top: 0;
            z-index: 32;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg {
            width: 245px;
            max-height: 58vh;
            height: auto;
          }
        }
        @media (min-width: 1780px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin {
            right: 14px;
            bottom: 46px;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg {
            width: 286px;
            max-height: 62vh;
          }
        }
        @media (min-width: 1920px) {
          .winter-tree-slot-calendar,
          .winter-tree-slot-admin {
            right: 22px;
            bottom: 46px;
          }
          .winter-tree-slot-calendar > svg,
          .winter-tree-slot-admin > svg {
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
      <div className="absolute inset-x-0 bottom-0 h-[112px] overflow-hidden">
        <div
          className="winter-ground-mist-layer absolute bottom-[12px] -left-[18%] w-[136%] h-[74px] blur-[18px]"
          style={{
            background:
              'radial-gradient(ellipse 28% 80% at 16% 90%, rgba(224,242,254,0.28) 0%, transparent 74%), radial-gradient(ellipse 34% 85% at 54% 92%, rgba(186,230,253,0.22) 0%, transparent 72%), radial-gradient(ellipse 24% 80% at 88% 88%, rgba(165,243,252,0.34) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* М'який світловий рефлекс під ялинкою праворуч */}
      <div
        className="hidden xl:block absolute bottom-[8px] right-[-10px] w-[380px] h-[105px] rounded-full blur-[28px]"
        style={{
          background:
            'radial-gradient(ellipse 56% 50% at 52% 68%, rgba(224, 242, 254, 0.52) 0%, rgba(103, 232, 249, 0.24) 46%, transparent 76%)',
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

        <path
          d="M0 92 L0 42 C110 24, 215 30, 345 50 C475 70, 585 32, 715 34 C845 36, 945 56, 1085 40 C1205 26, 1295 16, 1375 24 C1412 28, 1430 34, 1440 38 L1440 92 Z"
          fill={`url(#${backGradId})`}
        />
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
 *  СВІТЛОВА ЯЛИНКА (без жорсткого конуса, зі зоряним пилом, боке і фіолетовим
 *  сяйвом, гранованою 8-променевою зіркою та вигнутим стовбуром)
 * ========================================================================== */

export function GlowingWinterTree({ placement = 'calendar' }: { placement?: 'calendar' | 'admin' }) {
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

  return (
    <div
      aria-hidden="true"
      className={placement === 'admin' ? 'winter-tree-slot-admin' : 'winter-tree-slot-calendar'}
    >
      <svg
        viewBox="0 0 320 460"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* М'які туманні сяйва замість жорсткого геометричного трикутника */}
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
          {/* Радіальні боке-кульки */}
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
          {/* Вигнутий темний стовбур із холодним відблиском */}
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
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.86" />
            <stop offset="32%" stopColor="#a5f3fc" stopOpacity="0.54" />
            <stop offset="66%" stopColor="#818cf8" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
          <filter id={blurSoftId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
          <filter id={blurWideId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* М'яке розсіяне сяйво всередині ялинки (замінює жорсткий конус) */}
        <ellipse cx="160" cy="146" rx="44" ry="52" fill={`url(#${auraNeckId})`} />
        <ellipse cx="160" cy="248" rx="92" ry="96" fill={`url(#${auraCoreId})`} />
        <ellipse cx="160" cy="340" rx="132" ry="66" fill={`url(#${auraLowId})`} />

        {/* Світловий ореол прямо під стовбуром на снігу */}
        <ellipse cx="160" cy="430" rx="116" ry="22" fill={`url(#${basePoolId})`} />
        <ellipse cx="160" cy="431" rx="34" ry="6.5" fill="#64748b" opacity="0.28" />

        {/* Природний вигнутий темний стовбур (як на референсі) */}
        <path
          d="M 150 388 C 149 405, 144 418, 134 429 Q 160 434 186 429 C 176 418, 171 405, 170 388 Z"
          fill={`url(#${trunkId})`}
        />
        <path
          d="M 150 390 C 149 405, 144 418, 134 429"
          stroke="#bae6fd"
          strokeWidth="0.9"
          strokeOpacity="0.48"
          fill="none"
        />
        <path
          d="M 170 390 C 171 405, 176 418, 186 429"
          stroke="#c4b5fd"
          strokeWidth="0.9"
          strokeOpacity="0.48"
          fill="none"
        />

        {/* Задні напівпрозорі витки спіралі */}
        <g strokeLinecap="round" fill="none">
          {TREE_DATA.mainBack.map((d, idx) => (
            <path key={`mb-${idx}`} d={d} stroke="#818cf8" strokeWidth="3.2" opacity="0.34" />
          ))}
          {TREE_DATA.accentBack.map((d, idx) => (
            <path key={`ab-${idx}`} d={d} stroke="#67e8f9" strokeWidth="1.6" opacity="0.24" />
          ))}
        </g>

        {/* Боке-вогники всередині силуету */}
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
                style={{
                  opacity: b.opacity,
                  animationDelay: `${b.delay}s`,
                }}
              />
            );
          })}
        </g>

        {/* Широка кольорова неонова аура передньої спіралі */}
        <g filter={`url(#${blurWideId})`} strokeLinecap="round" fill="none" opacity="0.62">
          {TREE_DATA.mainFront.map((seg, idx) => (
            <path key={`fw-${idx}`} d={seg.d} stroke={seg.glowColor} strokeWidth={seg.glowWidth} />
          ))}
          {TREE_DATA.accentFront.map((seg, idx) => (
            <path key={`aw-${idx}`} d={seg.d} stroke={seg.glowColor} strokeWidth={seg.glowWidth} />
          ))}
        </g>

        {/* Насичене середнє неонове світіння + чітка біла серцевина */}
        <g
          className="winter-ribbon-anim"
          strokeLinecap="round"
          fill="none"
          style={{ animation: 'winter-ribbon-breathe 4.4s ease-in-out infinite' }}
        >
          <g filter={`url(#${blurSoftId})`}>
            {TREE_DATA.mainFront.map((seg, idx) => (
              <path
                key={`fm-${idx}`}
                d={seg.d}
                stroke={seg.color}
                strokeWidth={seg.midWidth}
                opacity={seg.opacity}
              />
            ))}
            {TREE_DATA.accentFront.map((seg, idx) => (
              <path
                key={`am-${idx}`}
                d={seg.d}
                stroke={seg.color}
                strokeWidth={seg.midWidth}
                opacity={seg.opacity}
              />
            ))}
          </g>

          {TREE_DATA.mainFront.map((seg, idx) => (
            <path
              key={`fc-${idx}`}
              d={seg.d}
              stroke="#ffffff"
              strokeWidth={seg.coreWidth}
              opacity="0.92"
            />
          ))}
          {TREE_DATA.accentFront.map((seg, idx) => (
            <path
              key={`ac-${idx}`}
              d={seg.d}
              stroke="#f8fafc"
              strokeWidth={seg.coreWidth}
              opacity="0.82"
            />
          ))}
        </g>

        {/* Густий зоряний пил уздовж гірлянд і біля верхівки */}
        {TREE_DATA.fairyDust.map((p, idx) => (
          <circle
            key={`fd-${idx}`}
            className="winter-svg-twinkle"
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={p.color}
            style={{
              opacity: p.opacity,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}

        {/* Гострі 4-променеві іскри-спалахи */}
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

        {/* Гранована 8-променева кристалічна зірка (як на референсі) */}
        <circle cx="160" cy="54" r="46" fill={`url(#${starHaloId})`} />
        <g className="winter-tree-star">
          {/* Діагональні 4 промені з гранями */}
          <path d="M160 54 L138 30 L160 44 Z" fill="#e0f2fe" opacity="0.92" />
          <path d="M160 54 L138 30 L149 54 Z" fill="#7dd3fc" opacity="0.78" />
          <path d="M160 54 L182 30 L171 54 Z" fill="#e0f2fe" opacity="0.92" />
          <path d="M160 54 L182 30 L160 44 Z" fill="#7dd3fc" opacity="0.76" />
          <path d="M160 54 L182 78 L160 64 Z" fill="#bae6fd" opacity="0.88" />
          <path d="M160 54 L182 78 L171 54 Z" fill="#38bdf8" opacity="0.72" />
          <path d="M160 54 L138 78 L149 54 Z" fill="#bae6fd" opacity="0.88" />
          <path d="M160 54 L138 78 L160 64 Z" fill="#38bdf8" opacity="0.72" />

          {/* Головні вертикальні й горизонтальні гострі промені (3D-гранування) */}
          <path d="M160 10 L160 54 L152.5 46.5 Z" fill="#ffffff" />
          <path d="M160 10 L167.5 46.5 L160 54 Z" fill="#7dd3fc" opacity="0.9" />
          <path d="M160 102 L160 54 L167.5 61.5 Z" fill="#bae6fd" />
          <path d="M160 102 L152.5 61.5 L160 54 Z" fill="#ffffff" opacity="0.95" />
          <path d="M116 54 L160 54 L152.5 46.5 Z" fill="#e0f2fe" />
          <path d="M116 54 L152.5 61.5 L160 54 Z" fill="#7dd3fc" opacity="0.88" />
          <path d="M204 54 L160 54 L167.5 61.5 Z" fill="#7dd3fc" opacity="0.9" />
          <path d="M204 54 L167.5 46.5 L160 54 Z" fill="#ffffff" />

          {/* Яскраве серце зірки */}
          <circle cx="160" cy="54" r="6" fill="#ffffff" style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.98))' }} />
        </g>
      </svg>
    </div>
  );
}

/* ============================================================================
 *  ІНІЙ ПО КУТАХ + УНІКАЛЬНІ ІГРАШКИ (ДЛЯ КАЛЕНДАРЯ ТА ТІМЛІДСЬКОЇ)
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

      {/* employees: акуратно закріплені на верхній правій грані */}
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

      {/* requests: перенесено на ВЕРХНЮ світну грань картки між заголовком і кнопками */}
      {variant === 'requests' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:flex items-start gap-5 absolute top-0 left-[44%] -translate-x-1/2 z-10"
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

      {/* calendar bottom-left */}
      {variant === 'calendar' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <StringMountPin />
            <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
            <VintageIcicleOrnament size={15} />
          </div>
        </div>
      )}

      {/* form top-right */}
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