'use client';

import React, { useEffect, useId, useRef } from 'react';

// Перемикач заметілі: 'active' (варіант 4-1, жива заметіль) або 'calm' (спокійніший снігопад)
const BLIZZARD_INTENSITY: 'active' | 'calm' = 'active';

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

interface WindMistRibbon {
  x: number;
  y: number;
  length: number;
  thickness: number;
  speed: number;
  opacity: number;
}

interface SnowSparkleDot {
  left: string;
  bottom: string;
  size: number;
  delay: string;
}

const BANK_SPARKLES: SnowSparkleDot[] = [
  { left: '5%', bottom: '28px', size: 2.5, delay: '0.2s' },
  { left: '12%', bottom: '38px', size: 2, delay: '1.6s' },
  { left: '20%', bottom: '22px', size: 3, delay: '0.9s' },
  { left: '29%', bottom: '31px', size: 2, delay: '2.4s' },
  { left: '38%', bottom: '20px', size: 2.5, delay: '1.1s' },
  { left: '47%', bottom: '35px', size: 3, delay: '0.5s' },
  { left: '56%', bottom: '24px', size: 2, delay: '2.1s' },
  { left: '64%', bottom: '32px', size: 2.5, delay: '1.4s' },
  { left: '72%', bottom: '20px', size: 3, delay: '0.7s' },
  { left: '80%', bottom: '36px', size: 2.5, delay: '2.8s' },
  { left: '88%', bottom: '42px', size: 3, delay: '1.0s' },
  { left: '95%', bottom: '30px', size: 2.5, delay: '0.3s' },
];

const TREE_SPARKLES: { x: number; y: number; r: number; delay: number; color: string; star?: boolean }[] = [
  { x: 114, y: 86, r: 1.8, delay: 0.2, color: '#e0f2fe' },
  { x: 166, y: 92, r: 1.5, delay: 1.1, color: '#67e8f9' },
  { x: 126, y: 112, r: 3.5, delay: 0.6, color: '#ffffff', star: true },
  { x: 156, y: 124, r: 2, delay: 1.9, color: '#c4b5fd' },
  { x: 102, y: 146, r: 1.6, delay: 0.9, color: '#67e8f9' },
  { x: 176, y: 150, r: 3.5, delay: 2.3, color: '#e0f2fe', star: true },
  { x: 140, y: 166, r: 2, delay: 1.4, color: '#ffffff' },
  { x: 96, y: 184, r: 3.8, delay: 0.3, color: '#a5f3fc', star: true },
  { x: 164, y: 190, r: 1.8, delay: 2.6, color: '#d8b4fe' },
  { x: 188, y: 204, r: 2, delay: 0.8, color: '#67e8f9' },
  { x: 124, y: 214, r: 1.5, delay: 1.7, color: '#ffffff' },
  { x: 80, y: 226, r: 2.1, delay: 2.1, color: '#c4b5fd' },
  { x: 198, y: 242, r: 4.2, delay: 0.5, color: '#e0f2fe', star: true },
  { x: 152, y: 246, r: 1.8, delay: 1.3, color: '#67e8f9' },
  { x: 110, y: 256, r: 4, delay: 2.4, color: '#ffffff', star: true },
  { x: 64, y: 268, r: 1.7, delay: 0.7, color: '#a5f3fc' },
  { x: 178, y: 274, r: 2.2, delay: 1.8, color: '#d8b4fe' },
  { x: 214, y: 282, r: 1.8, delay: 0.4, color: '#67e8f9' },
  { x: 138, y: 294, r: 3.6, delay: 2.2, color: '#ffffff', star: true },
  { x: 54, y: 306, r: 3.8, delay: 1.2, color: '#a5f3fc', star: true },
  { x: 94, y: 314, r: 2, delay: 0.1, color: '#c4b5fd' },
  { x: 226, y: 314, r: 2.2, delay: 1.5, color: '#e0f2fe' },
  { x: 168, y: 326, r: 2.4, delay: 2.5, color: '#67e8f9' },
  { x: 116, y: 336, r: 1.8, delay: 0.9, color: '#ffffff' },
  { x: 242, y: 322, r: 3.2, delay: 1.6, color: '#d8b4fe', star: true },
  { x: 38, y: 328, r: 1.8, delay: 2.0, color: '#67e8f9' },
  { x: 196, y: 300, r: 1.6, delay: 0.6, color: '#ffffff' },
  { x: 74, y: 204, r: 1.4, delay: 1.4, color: '#bae6fd' },
  { x: 206, y: 178, r: 1.5, delay: 2.7, color: '#c4b5fd' },
  { x: 112, y: 164, r: 1.5, delay: 0.3, color: '#67e8f9' },
  { x: 158, y: 218, r: 1.7, delay: 2.1, color: '#e0f2fe' },
  { x: 126, y: 276, r: 1.5, delay: 1.0, color: '#d8b4fe' },
];

/* ============================================================================
 *  12 УНІКАЛЬНИХ ПІДВІСНИХ ПРИКРАС (без повторів)
 * ========================================================================== */

function GingerbreadManOrnament({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 28 32" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <linearGradient id="gmanBody" x1="6" y1="4" x2="22" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d99652" />
          <stop offset="55%" stopColor="#b57034" />
          <stop offset="100%" stopColor="#7f4719" />
        </linearGradient>
      </defs>
      {/* Вушко-петелька */}
      <circle cx="14" cy="2.6" r="1.6" stroke="#fde68a" strokeWidth="1" fill="none" />
      {/* Голова */}
      <circle cx="14" cy="8.5" r="5.2" fill="url(#gmanBody)" stroke="#6c3912" strokeWidth="0.6" />
      {/* Ручки й тулуб */}
      <path
        d="M5 15.2 C3.5 15.2, 2.8 16.5, 3.3 17.8 C3.8 19, 5.2 19.3, 6.8 18.8 L10 17.8 L9.3 23.2 L7.2 27.6 C6.5 29, 7.2 30.6, 8.7 30.9 C10 31.2, 11.2 30.3, 11.7 28.9 L14 23.8 L16.3 28.9 C16.8 30.3, 18 31.2, 19.3 30.9 C20.8 30.6, 21.5 29, 20.8 27.6 L18.7 23.2 L18 17.8 L21.2 18.8 C22.8 19.3, 24.2 19, 24.7 17.8 C25.2 16.5, 24.5 15.2, 23 15.2 L18.4 13.7 C16.8 13.2, 11.2 13.2, 9.6 13.7 Z"
        fill="url(#gmanBody)"
        stroke="#6c3912"
        strokeWidth="0.6"
      />
      {/* Біла глазур на ручках і ніжках */}
      <path d="M5.6 15.5 C6.3 16.5, 6 17.8, 6.7 18.6" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M22.4 15.5 C21.7 16.5, 22 17.8, 21.3 18.6" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M7.6 26.8 C8.8 26.1, 10.3 26.8, 11.5 27.4" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M20.4 26.8 C19.2 26.1, 17.7 26.8, 16.5 27.4" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
      {/* Обличчя */}
      <circle cx="12" cy="7.5" r="0.95" fill="#f8fafc" />
      <circle cx="16" cy="7.5" r="0.95" fill="#f8fafc" />
      <path d="M11.6 10.1 C12.8 11.5, 15.2 11.5, 16.4 10.1" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
      {/* Червоний метелик і ґудзики */}
      <path d="M11.7 14.3 L14 15.2 L11.7 16.1 Z M16.3 14.3 L14 15.2 L16.3 16.1 Z" fill="#f43f5e" />
      <circle cx="14" cy="18.2" r="1.2" fill="#67e8f9" />
      <circle cx="14" cy="21.5" r="1.2" fill="#fde68a" />
    </svg>
  );
}

function CandyCaneOrnament({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 24 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))' }}>
      <defs>
        <clipPath id="caneClip">
          <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" />
        </clipPath>
      </defs>
      <g clipPath="url(#caneClip)">
        <rect x="0" y="0" width="24" height="30" fill="#f8fafc" />
        <g stroke="#e11d48" strokeWidth="3.2">
          <line x1="-4" y1="6" x2="24" y2="-2" />
          <line x1="-4" y1="13" x2="24" y2="5" />
          <line x1="-4" y1="20" x2="24" y2="12" />
          <line x1="-4" y1="27" x2="24" y2="19" />
          <line x1="-4" y1="34" x2="24" y2="26" />
        </g>
      </g>
      {/* Блік скла */}
      <path d="M16.2 26.2 L16.2 9.5 C16.2 6, 13.4 3.1, 10 3.1" stroke="#ffffff" strokeWidth="0.9" strokeOpacity="0.7" strokeLinecap="round" transform="translate(1 0)" />
      {/* Контур */}
      <path d="M15.5 27 C15.5 28.1, 14.6 29, 13.5 29 C12.4 29, 11.5 28.1, 11.5 27 L11.5 9.5 C11.5 7, 9.8 5.2, 7.6 5.2 C5.6 5.2, 4.1 6.8, 4.1 8.8 C4.1 9.9, 3.2 10.8, 2.1 10.8 C1 10.8, 0.2 9.9, 0.2 8.8 C0.2 4.6, 3.4 1.3, 7.6 1.3 C12 1.3, 15.5 5, 15.5 9.5 Z" transform="translate(4 0)" stroke="#fecdd3" strokeWidth="0.5" strokeOpacity="0.65" />
    </svg>
  );
}

function BellOrnament({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 24 26" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.35))' }}>
      <defs>
        <linearGradient id="bellGold" x1="4" y1="6" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      {/* Маленький бантик зверху */}
      <path d="M12 5.2 C9 2, 6.2 4.5, 9.5 6.4 L12 6.4 Z" fill="#f43f5e" />
      <path d="M12 5.2 C15 2, 17.8 4.5, 14.5 6.4 L12 6.4 Z" fill="#e11d48" />
      <circle cx="12" cy="5.8" r="1.4" fill="#fda4af" />
      {/* Корпус дзвіночка */}
      <path d="M12 6 C7.8 6, 6.2 10.5, 5.8 14.5 C5.4 17.6, 3.8 18.8, 3.2 19.6 C3 20.1, 3.3 20.7, 4 20.7 L20 20.7 C20.7 20.7, 21 20.1, 20.8 19.6 C20.2 18.8, 18.6 17.6, 18.2 14.5 C17.8 10.5, 16.2 6, 12 6 Z" fill="url(#bellGold)" />
      {/* Світлий блік */}
      <path d="M9.6 8.8 C8.5 11.2, 8.2 14.6, 7.2 17.6" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.65" strokeLinecap="round" />
      {/* Язичок */}
      <circle cx="12" cy="21.6" r="2.1" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />
    </svg>
  );
}

function MittenOrnament({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id="mittenRed" x1="5" y1="8" x2="20" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      {/* Пухнастий манжет */}
      <rect x="6" y="3" width="12.5" height="5" rx="2.5" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.6" />
      {/* Тіло рукавички */}
      <path d="M6.8 8 L17.6 8 L18.4 17.5 C18.8 22.8, 15.6 25.8, 11.6 25.8 C7.8 25.8, 5.4 23.2, 5.4 18.8 L5.4 16.2 L3.1 17.8 C1.9 18.6, 0.7 17.5, 1.3 16.2 L3.8 11.4 C4.6 9.8, 5.7 9, 6.8 8 Z" fill="url(#mittenRed)" />
      {/* Маленька вишита зірочка */}
      <path d="M12.2 13.8 L12.9 15.8 L15 16.2 L12.9 16.8 L12.2 18.8 L11.5 16.8 L9.4 16.2 L11.5 15.8 Z" fill="#fef3c7" opacity="0.92" />
    </svg>
  );
}

function StockingOrnament({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.4))' }}>
      <defs>
        <linearGradient id="stockingVelvet" x1="8" y1="6" x2="20" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="65%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>
      {/* Манжет */}
      <rect x="8.2" y="2.5" width="11" height="4.8" rx="2.2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
      {/* Шкарпетка */}
      <path d="M9.2 7.2 L18.2 7.2 L18.2 17.5 C18.2 21.8, 15.4 25.2, 10.6 25.2 L5.8 25.2 C3.4 25.2, 1.8 23.6, 2 21.2 C2.2 19, 3.8 17.6, 6 17.6 L9.2 17.6 Z" fill="url(#stockingVelvet)" />
      {/* П’ятка й носок кремовим */}
      <path d="M6 17.6 C3.8 17.6, 2.2 19, 2 21.2 C1.8 23.6, 3.4 25.2, 5.8 25.2 L7.4 25.2 C6.4 22.8, 6.4 19.6, 7.2 17.6 Z" fill="#fef3c7" opacity="0.9" />
      <path d="M18.2 18.2 C15.2 18.4, 13.6 20.6, 13.8 23.8 C16.6 22.8, 18.2 20.6, 18.2 18.2 Z" fill="#fef3c7" opacity="0.88" />
    </svg>
  );
}

function VintageIcicleOrnament({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.95} viewBox="0 0 18 36" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 7px rgba(103,232,249,0.5))' }}>
      <defs>
        <linearGradient id="vIce" x1="2" y1="5" x2="16" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.45" />
          <stop offset="72%" stopColor="#a5f3fc" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      {/* Шапочка */}
      <rect x="6.5" y="1" width="5" height="3.2" rx="1" fill="#cbd5e1" />
      <path d="M9 4.2 C12.5 5.4, 13.8 8.2, 12.6 10.6 C11.4 13, 12.2 14.8, 11.4 17.5 C10.6 20.2, 10.2 24.4, 9 34 C7.8 24.4, 7.4 20.2, 6.6 17.5 C5.8 14.8, 6.6 13, 5.4 10.6 C4.2 8.2, 5.5 5.4, 9 4.2 Z" fill="url(#vIce)" stroke="#e0f2fe" strokeWidth="0.6" />
      {/* Спіральні ребра */}
      <path d="M6.4 9.5 C8.5 10.4, 10.6 10.4, 12.2 9.2" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.75" />
      <path d="M6.8 15.6 C8.4 16.4, 10.2 16.4, 11.4 15.4" stroke="#ffffff" strokeWidth="0.75" strokeOpacity="0.65" />
      <line x1="7.8" y1="6.4" x2="8.8" y2="30" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.7" strokeLinecap="round" />
    </svg>
  );
}

function DiamondBaubleOrnament({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 22 30" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.48))' }}>
      <defs>
        <linearGradient id="diamGlass" x1="2" y1="6" x2="20" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#cbd5e1" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#334155" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect x="8.5" y="2" width="5" height="3.2" rx="1" fill="#e2e8f0" />
      <polygon points="11,5.2 20,15 11,27.5 2,15" fill="url(#diamGlass)" stroke="#e0f2fe" strokeWidth="0.7" />
      <polyline points="2,15 11,13 20,15" stroke="#ffffff" strokeWidth="0.7" strokeOpacity="0.7" />
      <line x1="11" y1="5.2" x2="11" y2="27.5" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.6" />
      <polygon points="11,5.2 14.5,14 11,27.5" fill="#bae6fd" fillOpacity="0.22" />
    </svg>
  );
}

function PatternedBaubleOrnament({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 24 28" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 0 10px rgba(167,139,250,0.55))' }}>
      <defs>
        <radialGradient id="patBauble" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f5f3ff" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>
      </defs>
      <rect x="9.5" y="1.5" width="5" height="3.4" rx="1" fill="#ddd6fe" />
      <circle cx="12" cy="15.2" r="9.8" fill="url(#patBauble)" />
      {/* Святковий зигзаг */}
      <polyline points="2.8,15.5 6,12.5 9,15.5 12,12.5 15,15.5 18,12.5 21.2,15.5" stroke="#f5f3ff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <circle cx="7.5" cy="18.6" r="1" fill="#fde68a" opacity="0.85" />
      <circle cx="12" cy="19.5" r="1" fill="#e0f2fe" opacity="0.9" />
      <circle cx="16.5" cy="18.6" r="1" fill="#fde68a" opacity="0.85" />
    </svg>
  );
}

function SnowflakeCrystalA({ size = 19 }: { size?: number }) {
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

function SnowflakeStarB({ size = 17 }: { size?: number }) {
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
 *  ФОНОВА ЖИВА ЗАМЕТІЛЬ НА <canvas> (варіант 4-1 + css-анімації)
 * ========================================================================== */

export function WinterBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isActive = BLIZZARD_INTENSITY === 'active';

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

    const baseCount = isActive
      ? Math.min(155, Math.max(85, Math.floor(width / 11)))
      : Math.min(72, Math.max(40, Math.floor(width / 22)));

    const palette = ['#ffffff', '#e0f2fe', '#bae6fd', '#cffafe'];
    const flakes: CanvasFlake[] = Array.from({ length: baseCount }, (_, idx) => {
      const roll = (idx * 37) % 100;
      const layer: 0 | 1 | 2 = roll < 54 ? 0 : roll < 89 ? 1 : 2;
      const r =
        layer === 0
          ? 0.9 + Math.random() * 1.15
          : layer === 1
          ? 1.9 + Math.random() * 1.85
          : 5.5 + Math.random() * 5.8;
      const speedY =
        layer === 0
          ? (isActive ? 26 : 16) + Math.random() * 20
          : layer === 1
          ? (isActive ? 54 : 30) + Math.random() * 34
          : (isActive ? 88 : 44) + Math.random() * 44;
      const opacity =
        layer === 0
          ? 0.25 + Math.random() * 0.28
          : layer === 1
          ? 0.34 + Math.random() * 0.32
          : 0.14 + Math.random() * 0.14;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r,
        layer,
        speedY,
        driftX: (isActive ? 22 : 8) + Math.random() * (layer === 2 ? 32 : 18),
        phase: Math.random() * Math.PI * 2,
        opacity,
        tint: palette[Math.floor(Math.random() * palette.length)],
      };
    });

    const mistRibbons: WindMistRibbon[] = isActive
      ? Array.from({ length: 4 }, (_, i) => ({
          x: Math.random() * width,
          y: height * (0.2 + i * 0.2),
          length: 260 + Math.random() * 340,
          thickness: 26 + Math.random() * 38,
          speed: 36 + Math.random() * 32,
          opacity: 0.032 + Math.random() * 0.024,
        }))
      : [];

    const drawFrame = (timeSec: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // Хвилеподібні пориви вітру
      const gust = isActive
        ? 0.65 + 0.55 * Math.sin(timeSec * 0.24) + 0.28 * Math.sin(timeSec * 0.095 + 1.3)
        : 0.22 + 0.14 * Math.sin(timeSec * 0.18);

      // Легкі діагональні потоки сніжного туману (4-1)
      if (mistRibbons.length > 0) {
        ctx.save();
        for (const m of mistRibbons) {
          m.x += m.speed * gust * dt;
          m.y += m.speed * 0.28 * gust * dt;
          if (m.x - m.length > width || m.y > height + 100) {
            m.x = -m.length * 0.7;
            m.y = -40 + Math.random() * (height * 0.85);
          }
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(0.24);
          const g = ctx.createLinearGradient(-m.length / 2, 0, m.length / 2, 0);
          g.addColorStop(0, 'rgba(186,230,253,0)');
          g.addColorStop(0.5, `rgba(224,242,254,${m.opacity})`);
          g.addColorStop(1, 'rgba(186,230,253,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.length / 2, m.thickness, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3 шари снігу
      for (const f of flakes) {
        const wobble = Math.sin(timeSec * (f.layer === 0 ? 0.9 : 1.35) + f.phase) * (f.layer === 2 ? 16 : 10);
        f.x += (f.driftX * gust + wobble) * dt;
        f.y += f.speedY * (0.88 + gust * 0.16) * dt;

        if (f.y > height + f.r * 2) {
          f.y = -f.r * 2 - Math.random() * 24;
          f.x = Math.random() * (width + 140) - 70;
        }
        if (f.x > width + f.r * 2 + 40) {
          f.x = -f.r * 2 - 20;
        } else if (f.x < -f.r * 2 - 40) {
          f.x = width + f.r * 2 + 20;
        }

        if (f.layer === 2) {
          // Розфокусовані м'які боке-пластівці спереду
          const bg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
          bg.addColorStop(0, `rgba(224,242,254,${f.opacity})`);
          bg.addColorStop(0.45, `rgba(186,230,253,${f.opacity * 0.52})`);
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

    if (prefersReduced) {
      drawFrame(0, 0);
      window.addEventListener('resize', () => {
        resize();
        drawFrame(0, 0);
      });
      return;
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

    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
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
          0%, 100% { opacity: 0.8; }
          50% { opacity: 1; }
        }
        @keyframes winter-ribbon-flow {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes winter-star-pulse {
          0%, 100% { opacity: 0.9; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.08); }
        }
        @keyframes winter-ground-mist {
          0% { transform: translate3d(-18%, 0, 0); }
          100% { transform: translate3d(18%, 0, 0); }
        }
        @keyframes winter-scarf-wave {
          0%, 100% { transform: rotate(-4deg); }
          50% { transform: rotate(6deg); }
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
          animation: winter-ground-mist 16s ease-in-out infinite alternate;
        }
        .winter-scarf-tail {
          transform-box: fill-box;
          transform-origin: left top;
          animation: winter-scarf-wave 3.8s ease-in-out infinite;
        }
        /* Ялинка у календарі: під правою формою до 1679px, збоку на широких екранах */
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
            padding-top: 2.25rem;
          }
          .winter-tree-slot-calendar > svg {
            width: min(100%, 225px);
            max-height: 44vh;
            height: auto;
          }
        }
        @media (min-width: 1680px) {
          .winter-tree-slot-calendar {
            position: fixed;
            right: 22px;
            bottom: 58px;
            margin-top: 0;
            padding-top: 0;
            z-index: 35;
          }
          .winter-tree-slot-calendar > svg {
            width: 240px;
            max-height: 48vh;
          }
        }
        @media (min-width: 1860px) {
          .winter-tree-slot-calendar {
            right: 36px;
            bottom: 60px;
          }
          .winter-tree-slot-calendar > svg {
            width: 262px;
            max-height: 52vh;
          }
        }
        /* Ялинка у Тімлідській: тільки збоку, на малих екранах прихована */
        .winter-tree-slot-admin {
          display: none;
          pointer-events: none;
          user-select: none;
        }
        @media (min-width: 1620px) {
          .winter-tree-slot-admin {
            display: flex;
            position: fixed;
            right: 16px;
            bottom: 58px;
            z-index: 35;
          }
          .winter-tree-slot-admin > svg {
            width: 195px;
            max-height: 44vh;
            height: auto;
          }
        }
        @media (min-width: 1780px) {
          .winter-tree-slot-admin {
            right: 28px;
            bottom: 60px;
          }
          .winter-tree-slot-admin > svg {
            width: 230px;
            max-height: 48vh;
          }
        }
        @media (min-width: 1920px) {
          .winter-tree-slot-admin {
            right: 38px;
            bottom: 60px;
          }
          .winter-tree-slot-admin > svg {
            width: 255px;
            max-height: 52vh;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .winter-ornament-sway,
          .winter-ornament-sway-alt,
          .winter-svg-twinkle,
          .winter-dot-twinkle,
          .winter-tree-star,
          .winter-ribbon-anim,
          .winter-ground-mist-layer,
          .winter-scarf-tail {
            animation: none !important;
          }
        }
      `}</style>

      {/* Легка холодна атмосфера за снігопадом */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 68% 42% at 50% 0%, rgba(34, 211, 238, 0.08) 0%, transparent 72%), radial-gradient(ellipse 46% 45% at 8% 85%, rgba(99, 102, 241, 0.065) 0%, transparent 70%), radial-gradient(ellipse 50% 48% at 92% 76%, rgba(34, 211, 238, 0.075) 0%, transparent 70%)',
        }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </>
  );
}

/* ============================================================================
 *  3D СНІГОВИЙ НАМЕТ НАД ФУТЕРОМ (БЕЗ БУРУЛЬОК) + КОМПАКТНИЙ СНІГОВИК
 * ========================================================================== */

function CompactSnowman() {
  const uid = useId().replace(/:/g, '');
  const ballId = `smBall-${uid}`;
  const hatId = `smHat-${uid}`;
  const scarfId = `smScarf-${uid}`;
  const carrotId = `smCarrot-${uid}`;

  return (
    <svg
      viewBox="0 0 96 108"
      fill="none"
      aria-hidden="true"
      className="hidden sm:block absolute bottom-[14px] left-[16px] md:left-[3%] xl:left-[4.5%] w-[52px] md:w-[64px] xl:w-[74px] h-auto z-30"
      style={{ filter: 'drop-shadow(0 6px 10px rgba(7, 11, 20, 0.5))' }}
    >
      <defs>
        <radialGradient id={ballId} cx="36%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="56%" stopColor="#e2effc" />
          <stop offset="86%" stopColor="#9ec2e2" />
          <stop offset="100%" stopColor="#6c92b8" />
        </radialGradient>
        <linearGradient id={hatId} x1="34" y1="6" x2="62" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={scarfId} x1="32" y1="38" x2="66" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id={carrotId} x1="48" y1="32" x2="60" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
      </defs>

      {/* Контактна тінь на кучугурі */}
      <ellipse cx="48" cy="95" rx="23" ry="6.2" fill="#2c4a6b" opacity="0.46" />

      {/* Гілочки-ручки */}
      <g stroke="#5c4033" strokeWidth="2.1" strokeLinecap="round">
        <path d="M35 55 L16 44 M23 48 L19 41 M21 47 L15 47" />
        <path d="M61 55 L80 48 M73 50.5 L78 44" />
      </g>

      {/* Нижня куля */}
      <circle cx="48" cy="77" r="18.8" fill={`url(#${ballId})`} />
      {/* Середня куля */}
      <circle cx="48" cy="54.5" r="14.2" fill={`url(#${ballId})`} />
      {/* Голова */}
      <circle cx="48" cy="32.2" r="10.8" fill={`url(#${ballId})`} />

      {/* Шарфик (у кольорах сайту) */}
      <g className="winter-scarf-tail">
        <path d="M53 42.5 C57 47, 59 54, 57.5 60.5 C55.5 61.5, 53 60.5, 52 59.5 C52.6 54, 51 47.5, 49.5 43.2 Z" fill={`url(#${scarfId})`} />
        <line x1="53.6" y1="59.8" x2="53.4" y2="62.2" stroke="#67e8f9" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="56" y1="60.4" x2="56.2" y2="62.8" stroke="#c4b5fd" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <path d="M37.5 39.2 C42 42.2, 54 42.2, 58.5 39.2 C59.8 40.8, 59.5 43.8, 57.6 44.5 C53 46.2, 43 46.2, 38.4 44.5 C36.5 43.8, 36.2 40.8, 37.5 39.2 Z" fill={`url(#${scarfId})`} />

      {/* Ґудзики */}
      <circle cx="48" cy="53" r="1.95" fill="#0f172a" />
      <circle cx="47.4" cy="52.4" r="0.6" fill="#94a3b8" />
      <circle cx="48" cy="64" r="2.1" fill="#0f172a" />
      <circle cx="47.3" cy="63.3" r="0.65" fill="#94a3b8" />
      <circle cx="48" cy="75.5" r="2.2" fill="#0f172a" />
      <circle cx="47.3" cy="74.8" r="0.7" fill="#94a3b8" />

      {/* Обличчя */}
      <circle cx="42.2" cy="34.2" r="2" fill="#fda4af" opacity="0.28" />
      <circle cx="53.8" cy="34.2" r="2" fill="#fda4af" opacity="0.28" />
      <circle cx="44" cy="29.6" r="1.55" fill="#0f172a" />
      <circle cx="43.5" cy="29.1" r="0.55" fill="#ffffff" />
      <circle cx="52" cy="29.6" r="1.55" fill="#0f172a" />
      <circle cx="51.5" cy="29.1" r="0.55" fill="#ffffff" />
      <path d="M47.8 31.8 L60.2 34.2 L47.6 35.6 C46.8 35.2, 46.8 32.3, 47.8 31.8 Z" fill={`url(#${carrotId})`} />
      <circle cx="43.8" cy="36.2" r="0.85" fill="#1e293b" />
      <circle cx="46.2" cy="37.7" r="0.85" fill="#1e293b" />
      <circle cx="48.8" cy="37.9" r="0.85" fill="#1e293b" />
      <circle cx="51.3" cy="37.3" r="0.85" fill="#1e293b" />

      {/* Циліндр із легким сніжком */}
      <g transform="rotate(-7 48 22)">
        <ellipse cx="48" cy="22.8" rx="14.5" ry="3.2" fill={`url(#${hatId})`} />
        <rect x="39.5" y="9" width="17" height="14" rx="2" fill={`url(#${hatId})`} />
        <rect x="39.5" y="18.2" width="17" height="3.2" fill="#22d3ee" opacity="0.85" />
        {/* Шапочка пухкого снігу на капелюшку */}
        <path d="M38.8 10.6 C39 6.6, 44.5 5.8, 49.5 6.8 C53.5 7.6, 56.8 8.2, 57.2 10.4 C54 11.4, 49.2 10, 45.4 10.8 C42.6 11.4, 39.8 11.4, 38.8 10.6 Z" fill="#f8fafc" />
        <path d="M34 22 C35.5 20.6, 38.2 20.6, 39.6 21.6 C38 22.4, 35.6 22.6, 34 22 Z" fill="#e2e8f0" />
      </g>
    </svg>
  );
}

export function WinterSnowBank() {
  const uid = useId().replace(/:/g, '');
  const backGradId = `bankBack-${uid}`;
  const midGradId = `bankMid-${uid}`;
  const frontGradId = `bankFront-${uid}`;
  const rimGlowId = `bankRim-${uid}`;
  const shadowSoftId = `bankShadow-${uid}`;
  const bottomFadeId = `bankBottom-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute bottom-full inset-x-0 h-[84px] overflow-visible z-20 -mb-px"
    >
      {/* Атмосферна низова поземка над гребенем */}
      <div className="absolute inset-x-0 bottom-0 h-[84px] overflow-hidden">
        <div
          className="winter-ground-mist-layer absolute bottom-[10px] -left-[20%] w-[140%] h-[56px] blur-[16px]"
          style={{
            background:
              'radial-gradient(ellipse 30% 80% at 18% 95%, rgba(186,230,253,0.22) 0%, transparent 72%), radial-gradient(ellipse 36% 85% at 58% 95%, rgba(224,242,254,0.18) 0%, transparent 72%), radial-gradient(ellipse 26% 80% at 89% 95%, rgba(165,243,252,0.24) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Багатошаровий 3D-сніговий намет (без бурульок) */}
      <svg
        viewBox="0 0 1440 84"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[84px]"
      >
        <defs>
          <linearGradient id={backGradId} x1="0" y1="10" x2="0" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.58" />
            <stop offset="35%" stopColor="#6c8fb3" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#172438" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={midGradId} x1="0" y1="22" x2="0" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f1f7fd" stopOpacity="0.96" />
            <stop offset="28%" stopColor="#bdd6ee" stopOpacity="0.9" />
            <stop offset="68%" stopColor="#6888ab" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#263b57" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id={frontGradId} x1="0" y1="30" x2="0" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="22%" stopColor="#e6f2fc" />
            <stop offset="56%" stopColor="#9fc0de" />
            <stop offset="86%" stopColor="#567699" />
            <stop offset="100%" stopColor="#2c435e" />
          </linearGradient>
          <linearGradient id={rimGlowId} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.85" />
            <stop offset="26%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="58%" stopColor="#bae6fd" stopOpacity="0.9" />
            <stop offset="86%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={bottomFadeId} x1="0" y1="74" x2="0" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#070b14" stopOpacity="0" />
            <stop offset="100%" stopColor="#070b14" stopOpacity="0.72" />
          </linearGradient>
          <filter id={shadowSoftId} x="-2%" y="-20%" width="104%" height="140%">
            <feDropShadow dx="0" dy="-3" stdDeviation="4" floodColor="#7dd3fc" floodOpacity="0.26" />
          </filter>
        </defs>

        {/* 1. Дальній плавний пагорб */}
        <path
          d="M0 84 L0 36 C95 22, 180 28, 285 44 C395 60, 495 30, 615 32 C725 34, 815 54, 930 39 C1045 24, 1135 50, 1245 30 C1320 16, 1388 18, 1440 28 L1440 84 Z"
          fill={`url(#${backGradId})`}
        />

        {/* 2. Середній 3D-шар з об'ємними западинами та гребенями */}
        <path
          d="M0 84 L0 44 C65 34, 135 30, 225 46 C315 62, 415 58, 505 42 C605 24, 705 56, 805 49 C905 42, 995 26, 1105 43 C1195 57, 1275 26, 1355 24 C1395 23, 1420 27, 1440 31 L1440 84 Z"
          fill={`url(#${midGradId})`}
        />
        {/* Світловий блік по гребеню середнього пагорба */}
        <path
          d="M0 44 C65 34, 135 30, 225 46 C315 62, 415 58, 505 42 C605 24, 705 56, 805 49 C905 42, 995 26, 1105 43 C1195 57, 1275 26, 1355 24 C1395 23, 1420 27, 1440 31"
          stroke="#ffffff"
          strokeOpacity="0.48"
          strokeWidth="1.5"
          fill="none"
        />

        {/* 3. Передній скульптурний 3D-сніг */}
        <g filter={`url(#${shadowSoftId})`}>
          <path
            d="M0 84 L0 54 C70 40, 145 36, 235 52 C330 68, 415 66, 515 50 C600 36, 675 62, 775 59 C875 56, 955 36, 1055 48 C1155 60, 1235 46, 1315 36 C1370 29, 1412 31, 1440 38 L1440 84 Z"
            fill={`url(#${frontGradId})`}
          />
          <path
            d="M0 54 C70 40, 145 36, 235 52 C330 68, 415 66, 515 50 C600 36, 675 62, 775 59 C875 56, 955 36, 1055 48 C1155 60, 1235 46, 1315 36 C1370 29, 1412 31, 1440 38"
            stroke={`url(#${rimGlowId})`}
            strokeWidth="2.1"
            fill="none"
          />
        </g>

        {/* М'яке затемнення під межею футера для чистого 3D-стику */}
        <rect x="0" y="74" width="1440" height="10" fill={`url(#${bottomFadeId})`} />
      </svg>

      {/* Кришталеві іскри на снігу */}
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
            boxShadow: '0 0 6px rgba(186, 230, 253, 0.95)',
          }}
        />
      ))}

      {/* Компактний сніговик на лівому схилі замету */}
      <CompactSnowman />
    </div>
  );
}

/* ============================================================================
 *  СВІТЛОВА ЯЛИНКА (повністю в кадрі справа + адаптивне приховування)
 * ========================================================================== */

export function GlowingWinterTree({ placement = 'calendar' }: { placement?: 'calendar' | 'admin' }) {
  const uid = useId().replace(/:/g, '');
  const ribbonGradId = `winterRibbon-${uid}`;
  const ribbonAltGradId = `winterRibbonAlt-${uid}`;
  const glowFilterId = `winterGlow-${uid}`;
  const starGlowId = `winterStarGlow-${uid}`;
  const baseGlowId = `winterBaseGlow-${uid}`;
  const trunkGradId = `winterTrunk-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={placement === 'admin' ? 'winter-tree-slot-admin' : 'winter-tree-slot-calendar'}
    >
      <svg
        viewBox="0 0 280 390"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={ribbonGradId} x1="40" y1="60" x2="240" y2="340" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="30%" stopColor="#67e8f9" />
            <stop offset="65%" stopColor="#c4b5fd" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id={ribbonAltGradId} x1="230" y1="70" x2="50" y2="335" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#a78bfa" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={trunkGradId} x1="128" y1="335" x2="152" y2="375" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#334155" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#1e293b" stopOpacity="0.7" />
          </linearGradient>
          <radialGradient id={starGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="35%" stopColor="#a5f3fc" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={baseGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.34" />
            <stop offset="52%" stopColor="#8b5cf6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0b0f19" stopOpacity="0" />
          </radialGradient>
          <filter id={glowFilterId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Світловий рефлекс ялинки на 3D-снігу */}
        <ellipse cx="140" cy="364" rx="108" ry="22" fill={`url(#${baseGlowId})`} />

        {/* Акуратний силует стовбура */}
        <path d="M133 328 L147 328 L151 366 Q140 370 129 366 Z" fill={`url(#${trunkGradId})`} />

        <path
          d="M140 52 L236 332 Q140 356 44 332 Z"
          fill={`url(#${baseGlowId})`}
          opacity="0.34"
        />

        <g opacity="0.34" stroke={`url(#${ribbonAltGradId})`} strokeWidth="2.4" strokeLinecap="round">
          <path d="M152 104 C178 110, 174 128, 122 134" />
          <path d="M164 176 C198 180, 198 202, 112 210" />
          <path d="M184 256 C226 258, 224 282, 92 292" />
        </g>

        <g filter={`url(#${glowFilterId})`} className="winter-ribbon-anim" style={{ animation: 'winter-ribbon-breathe 4.4s ease-in-out infinite' }}>
          <path d="M140 60 C122 72, 114 96, 152 104" stroke={`url(#${ribbonGradId})`} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M118 134 C92 142, 102 172, 164 176" stroke={`url(#${ribbonGradId})`} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M102 210 C66 220, 86 254, 184 256" stroke={`url(#${ribbonGradId})`} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M82 292 C34 306, 56 342, 198 338 C232 337, 250 326, 236 312" stroke={`url(#${ribbonGradId})`} strokeWidth="5" strokeLinecap="round" />
          <path
            d="M140 66 C160 80, 164 98, 124 114 C102 124, 114 148, 168 156 C194 160, 186 184, 104 196 C68 202, 82 230, 188 238 C228 242, 224 268, 86 280 C40 284, 46 316, 176 324 C218 327, 240 318, 242 308"
            stroke={`url(#${ribbonAltGradId})`}
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.88"
          />
        </g>

        <path
          d="M140 60 C122 72, 114 96, 152 104 M118 134 C92 142, 102 172, 164 176 M102 210 C66 220, 86 254, 184 256 M82 292 C34 306, 56 342, 198 338 C232 337, 250 326, 236 312"
          stroke="#ffffff"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          className="winter-ribbon-anim"
          d="M140 66 C160 80, 164 98, 124 114 C102 124, 114 148, 168 156 C194 160, 186 184, 104 196 C68 202, 82 230, 188 238 C228 242, 224 268, 86 280 C40 284, 46 316, 176 324 C218 327, 240 318, 242 308"
          stroke="#ffffff"
          strokeWidth="1.4"
          strokeDasharray="10 38"
          strokeLinecap="round"
          opacity="0.7"
          style={{ animation: 'winter-ribbon-flow 4.2s linear infinite' }}
        />

        {TREE_SPARKLES.map((s, idx) =>
          s.star ? (
            <path
              key={idx}
              className="winter-svg-twinkle"
              d={`M${s.x} ${s.y - s.r * 1.9} L${s.x + s.r * 0.45} ${s.y - s.r * 0.45} L${s.x + s.r * 1.9} ${s.y} L${s.x + s.r * 0.45} ${s.y + s.r * 0.45} L${s.x} ${s.y + s.r * 1.9} L${s.x - s.r * 0.45} ${s.y + s.r * 0.45} L${s.x - s.r * 1.9} ${s.y} L${s.x - s.r * 0.45} ${s.y - s.r * 0.45} Z`}
              fill={s.color}
              style={{
                animationDelay: `${s.delay}s`,
                filter: `drop-shadow(0 0 4px ${s.color})`,
              }}
            />
          ) : (
            <circle
              key={idx}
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
          )
        )}

        <circle cx="140" cy="40" r="32" fill={`url(#${starGlowId})`} />
        <g className="winter-tree-star">
          <path
            d="M140 8 L143.2 36.8 L172 40 L143.2 43.2 L140 72 L136.8 43.2 L108 40 L136.8 36.8 Z"
            fill="#e0f2fe"
            style={{ filter: 'drop-shadow(0 0 8px rgba(103, 232, 249, 0.95))' }}
          />
          <path
            d="M140 20 L142.2 37.8 L160 40 L142.2 42.2 L140 60 L137.8 42.2 L120 40 L137.8 37.8 Z"
            fill="#ffffff"
          />
          <line x1="126" y1="26" x2="154" y2="54" stroke="#cffafe" strokeWidth="1.2" opacity="0.7" />
          <line x1="154" y1="26" x2="126" y2="54" stroke="#cffafe" strokeWidth="1.2" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}

/* ============================================================================
 *  ПОМІТНИЙ ІНІЙ ПО КУТАХ КАРТОК + 12 УНІКАЛЬНИХ ПІДВІСНИХ ПРИКРАС
 * ========================================================================== */

function FrostCornerPattern({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 88 52"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute top-0 ${flip ? 'right-0 -scale-x-100' : 'left-0'} w-[74px] sm:w-[88px] h-auto opacity-85 z-0`}
    >
      {/* Морозна папороть та гілочки кристалів */}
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
      {/* Крихітні іскри інею */}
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

export function FrostedCardOverlay({
  variant,
  hangBottom = false,
}: {
  variant: 'balanceLeft' | 'balanceRight' | 'calendar' | 'form' | 'myRequests';
  hangBottom?: boolean;
}) {
  return (
    <>
      {/* Чітке морозне світіння та крижана верхня кромка */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0"
        style={{
          boxShadow:
            'inset 0 1.5px 0 0 rgba(224, 242, 254, 0.65), inset 0 22px 34px -18px rgba(125, 211, 252, 0.34), inset 14px 0 28px -22px rgba(186, 230, 253, 0.25), inset -14px 0 28px -22px rgba(186, 230, 253, 0.25)',
          background:
            variant === 'calendar'
              ? 'radial-gradient(ellipse 30% 24% at 0% 0%, rgba(186, 230, 253, 0.22) 0%, transparent 72%), radial-gradient(ellipse 30% 24% at 100% 0%, rgba(186, 230, 253, 0.2) 0%, transparent 72%)'
              : 'radial-gradient(ellipse 58% 50% at 100% 0%, rgba(186, 230, 253, 0.26) 0%, transparent 72%), radial-gradient(ellipse 36% 42% at 0% 0%, rgba(165, 243, 252, 0.16) 0%, transparent 72%)',
        }}
      >
        <FrostCornerPattern />
        <FrostCornerPattern flip />
      </div>

      {/* balanceLeft: 3 унікальні прикраси */}
      {variant === 'balanceLeft' && (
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

      {/* balanceRight: 3 інші унікальні прикраси */}
      {variant === 'balanceRight' && (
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

      {/* calendar bottom-left: різьблена скляна бурулька */}
      {variant === 'calendar' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-200/75 to-white/35" />
            <VintageIcicleOrnament size={15} />
          </div>
        </div>
      )}

      {/* form top-right: північна зірка */}
      {variant === 'form' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-4 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/80 to-white/40" />
            <NorthStarOrnament size={16} />
          </div>
        </div>
      )}

      {/* hangBottom: 4 останні унікальні прикраси */}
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

/* ============================================================================
 *  РЕАЛІСТИЧНИЙ РАНДОМНИЙ 3D-СНІГ + ПРОЗОРІ СКЛЯНІ БУРУЛЬКИ (ТІМЛІДСЬКА)
 *  Окремі SVG-кластери гарантують 1:1 пропорції бурульок на будь-якій ширині
 * ========================================================================== */

function TransparentIcicle({
  x,
  topY,
  width,
  length,
  bodyGradId,
  rimGradId,
  tipOffset = 0,
}: {
  x: number;
  topY: number;
  width: number;
  length: number;
  bodyGradId: string;
  rimGradId: string;
  tipOffset?: number;
}) {
  const half = width / 2;
  const tipX = x + tipOffset;
  const tipY = topY + length;
  const d = [
    `M ${x - half} ${topY}`,
    `C ${x - half * 0.86} ${topY + length * 0.25}, ${x - half * 0.5 + tipOffset * 0.35} ${topY + length * 0.62}, ${tipX - 0.85} ${tipY - 1.5}`,
    `Q ${tipX} ${tipY + 0.85}, ${tipX + 0.85} ${tipY - 1.5}`,
    `C ${x + half * 0.5 + tipOffset * 0.35} ${topY + length * 0.6}, ${x + half * 0.86} ${topY + length * 0.24}, ${x + half} ${topY}`,
    'Z',
  ].join(' ');

  return (
    <g>
      <path d={d} fill={`url(#${bodyGradId})`} stroke={`url(#${rimGradId})`} strokeWidth="0.65" />
      <line
        x1={x - half * 0.26}
        y1={topY + 1.4}
        x2={tipX - 0.25}
        y2={tipY - length * 0.16}
        stroke="#ffffff"
        strokeWidth={width >= 7.5 ? 0.9 : 0.62}
        strokeOpacity="0.82"
        strokeLinecap="round"
      />
      {length >= 24 && (
        <line
          x1={x + half * 0.22}
          y1={topY + length * 0.16}
          x2={tipX + 0.45}
          y2={topY + length * 0.54}
          stroke="#bae6fd"
          strokeWidth="0.5"
          strokeOpacity="0.46"
          strokeLinecap="round"
        />
      )}
      <circle cx={tipX} cy={tipY - 0.7} r={width >= 7.5 ? 1.15 : 0.82} fill="#e0f2fe" fillOpacity="0.88" />
    </g>
  );
}

function SnowDefs({
  snowGradId,
  iceBodyId,
  iceRimId,
  shadowId,
}: {
  snowGradId: string;
  iceBodyId: string;
  iceRimId: string;
  shadowId: string;
}) {
  return (
    <defs>
      <linearGradient id={snowGradId} x1="0" y1="0" x2="0" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="48%" stopColor="#dcebfa" />
        <stop offset="82%" stopColor="#9ab6d3" />
        <stop offset="100%" stopColor="#6b85a1" />
      </linearGradient>
      {/* Надпрозоре скло: по краях крижаний відблиск, у центрі майже повна прозорість */}
      <linearGradient id={iceBodyId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.44" />
        <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.16" />
        <stop offset="56%" stopColor="#ffffff" stopOpacity="0.06" />
        <stop offset="80%" stopColor="#7dd3fc" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.4" />
      </linearGradient>
      <linearGradient id={iceRimId} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.68" />
        <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.62" />
      </linearGradient>
      <filter id={shadowId} x="-8%" y="-25%" width="116%" height="180%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.6" floodColor="#020617" floodOpacity="0.72" />
      </filter>
    </defs>
  );
}

export function SnowCapOverlay({
  variant,
}: {
  variant: 'leads' | 'whitelist' | 'employees' | 'requests';
}) {
  const uid = useId().replace(/:/g, '');
  const sGrad = `scSnow-${uid}`;
  const iBody = `scIceBody-${uid}`;
  const iRim = `scIceRim-${uid}`;
  const sShad = `scShad-${uid}`;

  if (variant === 'leads') {
    return (
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 h-[68px]">
        {/* Лівий кут: пухка кучугура + довгі та короткі прозорі бурульки */}
        <svg viewBox="0 0 164 68" className="absolute left-[-2px] top-0 w-[164px] h-[68px]">
          <SnowDefs snowGradId={sGrad} iceBodyId={iBody} iceRimId={iRim} shadowId={sShad} />
          <TransparentIcicle x={8} topY={13} width={7.8} length={46} bodyGradId={iBody} rimGradId={iRim} tipOffset={0.4} />
          <TransparentIcicle x={17} topY={12} width={5} length={16} bodyGradId={iBody} rimGradId={iRim} />
          <TransparentIcicle x={26} topY={11.5} width={6.2} length={31} bodyGradId={iBody} rimGradId={iRim} tipOffset={-0.3} />
          <TransparentIcicle x={37} topY={11} width={4} length={10} bodyGradId={iBody} rimGradId={iRim} />
          <TransparentIcicle x={51} topY={11} width={5.2} length={21} bodyGradId={iBody} rimGradId={iRim} />
          <path
            d="M1 13 C1 5, 11 1.5, 28 2.2 C44 2.8, 52 0.8, 71 3.4 C90 6, 108 5.2, 126 7.8 C142 10.1, 154 9.5, 160 11.2 C136 12.6, 108 11.2, 84 12.8 C60 14.2, 42 11, 24 14.6 C10 17.5, 1 17.2, 1 13 Z"
            fill={`url(#${sGrad})`}
            filter={`url(#${sShad})`}
          />
          <path d="M12 5.2 C30 3, 56 3.6, 86 6.4 C112 8.2, 134 8.6, 148 10" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" opacity="0.92" />
        </svg>

        {/* Рандомний острівець правіше центру (залишаючи чисті прогалини) */}
        <svg viewBox="0 0 120 36" className="hidden sm:block absolute left-[46%] top-[1px] w-[120px] h-[36px]">
          <SnowDefs snowGradId={`${sGrad}b`} iceBodyId={`${iBody}b`} iceRimId={`${iRim}b`} shadowId={`${sShad}b`} />
          <TransparentIcicle x={34} topY={10} width={4.2} length={11} bodyGradId={`${iBody}b`} rimGradId={`${iRim}b`} />
          <TransparentIcicle x={62} topY={10.5} width={4.8} length={16} bodyGradId={`${iBody}b`} rimGradId={`${iRim}b`} />
          <path
            d="M4 9.5 C16 3.8, 34 2.5, 52 5.2 C68 7.5, 82 3.6, 98 6.8 C108 8.8, 113 9.2, 116 10.2 C92 11.8, 66 10.4, 42 11.6 C24 12.5, 11 11.2, 4 9.5 Z"
            fill={`url(#${sGrad}b)`}
            filter={`url(#${sShad}b)`}
          />
          <path d="M18 6.2 C36 4.4, 58 6.6, 84 6.2" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.88" />
        </svg>

        {/* Правий кут: компактна шапочка + 2 прозорі бурульки */}
        <svg viewBox="0 0 98 48" className="absolute right-[-2px] top-0 w-[98px] h-[48px]">
          <SnowDefs snowGradId={`${sGrad}c`} iceBodyId={`${iBody}c`} iceRimId={`${iRim}c`} shadowId={`${sShad}c`} />
          <TransparentIcicle x={88} topY={11.5} width={6} length={29} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <TransparentIcicle x={77} topY={10.5} width={4.2} length={12} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <path
            d="M96 11.5 C96 5.5, 88 2.8, 74 3.5 C58 4.4, 42 6.8, 22 8.2 C12 8.9, 6 9.5, 3 10.4 C24 11.6, 48 10.8, 70 11.8 C82 12.4, 89 14.5, 94.5 14.8 C96 14.8, 96 13.4, 96 11.5 Z"
            fill={`url(#${sGrad}c)`}
            filter={`url(#${sShad}c)`}
          />
          <path d="M84 5.5 C68 4.6, 46 6.8, 26 8.6" stroke="#ffffff" strokeWidth="1.25" strokeLinecap="round" opacity="0.9" />
        </svg>
      </div>
    );
  }

  if (variant === 'whitelist') {
    return (
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 h-[72px]">
        {/* Лівий кут: легка присипка */}
        <svg viewBox="0 0 100 38" className="absolute left-[-2px] top-0 w-[100px] h-[38px]">
          <SnowDefs snowGradId={sGrad} iceBodyId={iBody} iceRimId={iRim} shadowId={sShad} />
          <TransparentIcicle x={11} topY={10.5} width={4.6} length={19} bodyGradId={iBody} rimGradId={iRim} />
          <TransparentIcicle x={22} topY={10} width={3.8} length={10} bodyGradId={iBody} rimGradId={iRim} />
          <path
            d="M1 10.6 C1 5.4, 9 3.2, 22 3.8 C38 4.5, 58 7.2, 82 8.4 C90 8.8, 94 9.5, 96 10.2 C72 11.5, 44 10.6, 22 11.8 C10 12.6, 1 13.5, 1 10.6 Z"
            fill={`url(#${sGrad})`}
            filter={`url(#${sShad})`}
          />
          <path d="M12 5.8 C32 5.4, 58 7.4, 78 8.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.88" />
        </svg>

        {/* Окремий пухкий клаптик ліворуч від центру */}
        <svg viewBox="0 0 112 28" className="hidden sm:block absolute left-[28%] top-[2px] w-[112px] h-[28px]">
          <SnowDefs snowGradId={`${sGrad}b`} iceBodyId={`${iBody}b`} iceRimId={`${iRim}b`} shadowId={`${sShad}b`} />
          <TransparentIcicle x={56} topY={9.5} width={3.6} length={9} bodyGradId={`${iBody}b`} rimGradId={`${iRim}b`} />
          <path
            d="M4 9 C18 2.8, 42 1.8, 66 4.4 C84 6.2, 98 7.4, 108 9.2 C84 10.6, 38 10.8, 4 9 Z"
            fill={`url(#${sGrad}b)`}
            filter={`url(#${sShad}b)`}
          />
          <path d="M22 5.2 C44 3.4, 70 5.2, 92 7.2" stroke="#ffffff" strokeWidth="1.15" strokeLinecap="round" opacity="0.88" />
        </svg>

        {/* Правий кут: великий замет + 6 різнокаліберних прозорих бурульок */}
        <svg viewBox="0 0 184 72" className="absolute right-[-2px] top-0 w-[184px] h-[72px]">
          <SnowDefs snowGradId={`${sGrad}c`} iceBodyId={`${iBody}c`} iceRimId={`${iRim}c`} shadowId={`${sShad}c`} />
          <TransparentIcicle x={174} topY={12.5} width={8.2} length={51} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} tipOffset={-0.3} />
          <TransparentIcicle x={162} topY={12} width={5.2} length={18} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <TransparentIcicle x={151} topY={11.5} width={6.8} length={37} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} tipOffset={0.4} />
          <TransparentIcicle x={138} topY={11} width={4.2} length={11} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <TransparentIcicle x={125} topY={11} width={5.8} length={27} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <TransparentIcicle x={109} topY={10.5} width={3.9} length={12} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <path
            d="M182 13 C182 5.2, 173 1.4, 156 2.2 C138 3, 128 0.5, 106 3 C84 5.5, 62 6.8, 38 8.2 C22 9.1, 11 9.6, 4 10.6 C34 11.8, 68 11.2, 98 12.6 C126 14, 146 10.8, 164 14.4 C174 16.5, 182 16.8, 182 13 Z"
            fill={`url(#${sGrad}c)`}
            filter={`url(#${sShad}c)`}
          />
          <path d="M170 4.8 C148 2.8, 120 3.4, 92 6 C66 7.8, 42 8.4, 20 9.6" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" opacity="0.92" />
        </svg>
      </div>
    );
  }

  if (variant === 'employees') {
    return (
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 h-[76px]">
        {/* Лівий кут: великий пагорб + 6 прозорих бурульок (довгі біля самого краю) */}
        <svg viewBox="0 0 208 76" className="absolute left-[-2px] top-0 w-[208px] h-[76px]">
          <SnowDefs snowGradId={sGrad} iceBodyId={iBody} iceRimId={iRim} shadowId={sShad} />
          <TransparentIcicle x={8} topY={13} width={8.4} length={53} bodyGradId={iBody} rimGradId={iRim} tipOffset={0.5} />
          <TransparentIcicle x={19} topY={12} width={5} length={16} bodyGradId={iBody} rimGradId={iRim} />
          <TransparentIcicle x={30} topY={11.5} width={6.8} length={36} bodyGradId={iBody} rimGradId={iRim} tipOffset={-0.4} />
          <TransparentIcicle x={43} topY={11.2} width={4.2} length={11} bodyGradId={iBody} rimGradId={iRim} />
          <TransparentIcicle x={59} topY={11} width={5.6} length={24} bodyGradId={iBody} rimGradId={iRim} />
          <TransparentIcicle x={78} topY={10.5} width={4} length={9} bodyGradId={iBody} rimGradId={iRim} />
          <path
            d="M1 13.2 C1 5, 11 1.4, 30 2.2 C50 3, 62 0.6, 86 3.2 C112 6, 138 5.2, 166 7.8 C184 9.5, 196 9.8, 204 11.2 C172 12.6, 136 11.2, 102 12.8 C70 14.4, 48 11, 26 14.8 C11 17.5, 1 17.4, 1 13.2 Z"
            fill={`url(#${sGrad})`}
            filter={`url(#${sShad})`}
          />
          <path d="M14 5 C40 2.6, 70 3.2, 108 6 C140 8, 168 8.4, 188 10" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.92" />
        </svg>

        {/* Розбитий тонкий острівець на ~26% ширини */}
        <svg viewBox="0 0 138 30" className="hidden md:block absolute left-[26%] top-[2px] w-[138px] h-[30px]">
          <SnowDefs snowGradId={`${sGrad}b`} iceBodyId={`${iBody}b`} iceRimId={`${iRim}b`} shadowId={`${sShad}b`} />
          <TransparentIcicle x={48} topY={9.8} width={4.2} length={13} bodyGradId={`${iBody}b`} rimGradId={`${iRim}b`} />
          <TransparentIcicle x={92} topY={9.2} width={3.6} length={8.5} bodyGradId={`${iBody}b`} rimGradId={`${iRim}b`} />
          <path
            d="M3 9 C20 3.8, 44 2.8, 68 5.6 C92 8.2, 114 4.2, 135 9.4 C104 10.8, 70 9.8, 42 11 C22 11.8, 10 10.6, 3 9 Z"
            fill={`url(#${sGrad}b)`}
            filter={`url(#${sShad}b)`}
          />
          <path d="M20 5.6 C44 4.2, 74 6.6, 110 6.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.86" />
        </svg>

        {/* Асиметричний подвійний замет правіше центру */}
        <svg viewBox="0 0 166 44" className="hidden lg:block absolute left-[55%] top-[1px] w-[166px] h-[44px]">
          <SnowDefs snowGradId={`${sGrad}c`} iceBodyId={`${iBody}c`} iceRimId={`${iRim}c`} shadowId={`${sShad}c`} />
          <TransparentIcicle x={44} topY={10.5} width={5.2} length={22} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <TransparentIcicle x={62} topY={10} width={3.9} length={10} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
          <TransparentIcicle x={118} topY={11} width={6} length={29} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} tipOffset={0.3} />
          <path
            d="M4 9.8 C24 3.4, 48 1.6, 76 5 C96 7.4, 116 2.2, 140 5.4 C154 7.2, 160 8.8, 163 10.4 C132 12, 98 10.6, 66 11.8 C38 12.8, 18 11.4, 4 9.8 Z"
            fill={`url(#${sGrad}c)`}
            filter={`url(#${sShad}c)`}
          />
          <path d="M22 5.8 C52 3.2, 86 6.4, 126 5.2 C142 4.8, 152 6.8, 158 8.4" stroke="#ffffff" strokeWidth="1.25" strokeLinecap="round" opacity="0.9" />
        </svg>

        {/* Правий кут: високий замет + довгі кришталеві бурульки */}
        <svg viewBox="0 0 186 76" className="absolute right-[-2px] top-0 w-[186px] h-[76px]">
          <SnowDefs snowGradId={`${sGrad}d`} iceBodyId={`${iBody}d`} iceRimId={`${iRim}d`} shadowId={`${sShad}d`} />
          <TransparentIcicle x={176} topY={12.5} width={8.4} length={54} bodyGradId={`${iBody}d`} rimGradId={`${iRim}d`} tipOffset={-0.4} />
          <TransparentIcicle x={165} topY={12} width={5.2} length={21} bodyGradId={`${iBody}d`} rimGradId={`${iRim}d`} />
          <TransparentIcicle x={153} topY={11.5} width={7} length={41} bodyGradId={`${iBody}d`} rimGradId={`${iRim}d`} tipOffset={0.3} />
          <TransparentIcicle x={140} topY={11} width={4.2} length={12} bodyGradId={`${iBody}d`} rimGradId={`${iRim}d`} />
          <TransparentIcicle x={122} topY={11} width={5.6} length={24} bodyGradId={`${iBody}d`} rimGradId={`${iRim}d`} />
          <path
            d="M184 12.8 C184 5.2, 174 1.6, 156 2.4 C138 3.2, 126 1.2, 102 3.8 C78 6.4, 52 7, 26 8.4 C14 9, 6 9.8, 3 10.6 C34 11.8, 70 11, 102 12.4 C132 13.8, 150 11, 168 14.2 C176 16, 184 16.4, 184 12.8 Z"
            fill={`url(#${sGrad}d)`}
            filter={`url(#${sShad}d)`}
          />
          <path d="M172 4.8 C148 3, 118 4.2, 86 6.6 C58 8, 36 8.6, 18 9.6" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" opacity="0.92" />
        </svg>
      </div>
    );
  }

  // variant === 'requests' (права сторона навмисно акуратна, НЕ перекриває кнопки!)
  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 h-[72px]">
      {/* Лівий кут: великий пагорб + виразний пучок бурульок */}
      <svg viewBox="0 0 220 72" className="absolute left-[-2px] top-0 w-[220px] h-[72px]">
        <SnowDefs snowGradId={sGrad} iceBodyId={iBody} iceRimId={iRim} shadowId={sShad} />
        <TransparentIcicle x={9} topY={13} width={8} length={42} bodyGradId={iBody} rimGradId={iRim} tipOffset={0.3} />
        <TransparentIcicle x={20} topY={12} width={4.8} length={14} bodyGradId={iBody} rimGradId={iRim} />
        <TransparentIcicle x={31} topY={12} width={7.6} length={51} bodyGradId={iBody} rimGradId={iRim} tipOffset={-0.3} />
        <TransparentIcicle x={45} topY={11.5} width={5.2} length={19} bodyGradId={iBody} rimGradId={iRim} />
        <TransparentIcicle x={62} topY={11} width={6} length={29} bodyGradId={iBody} rimGradId={iRim} />
        <path
          d="M1 13.2 C1 5.2, 12 1.6, 32 2.4 C54 3.2, 68 0.8, 94 3.4 C122 6, 150 5.4, 178 8 C196 9.6, 208 10, 216 11.4 C182 12.8, 144 11.4, 108 12.8 C74 14.2, 50 11.2, 26 14.8 C11 17.4, 1 17.2, 1 13.2 Z"
          fill={`url(#${sGrad})`}
          filter={`url(#${sShad})`}
        />
        <path d="M16 5.2 C44 2.8, 76 3.6, 118 6.2 C152 8.2, 180 8.6, 200 10.2" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.92" />
      </svg>

      {/* Острівець на ~34% */}
      <svg viewBox="0 0 112 30" className="hidden md:block absolute left-[34%] top-[2px] w-[112px] h-[30px]">
        <SnowDefs snowGradId={`${sGrad}b`} iceBodyId={`${iBody}b`} iceRimId={`${iRim}b`} shadowId={`${sShad}b`} />
        <TransparentIcicle x={46} topY={9.5} width={4.2} length={13} bodyGradId={`${iBody}b`} rimGradId={`${iRim}b`} />
        <path
          d="M4 9.2 C20 3, 46 2, 72 4.8 C88 6.6, 100 7.6, 108 9.2 C82 10.6, 38 10.8, 4 9.2 Z"
          fill={`url(#${sGrad}b)`}
          filter={`url(#${sShad}b)`}
        />
        <path d="M22 5.4 C46 3.6, 74 5.4, 92 7.2" stroke="#ffffff" strokeWidth="1.15" strokeLinecap="round" opacity="0.88" />
      </svg>

      {/* Тоненький слід на ~55% (без бурульок) */}
      <svg viewBox="0 0 96 14" className="hidden lg:block absolute left-[55%] top-[3px] w-[96px] h-[14px]">
        <path
          d="M3 8.8 C22 3.2, 52 2.6, 76 5.2 C86 6.4, 91 7.6, 93 9 C68 10.2, 28 10, 3 8.8 Z"
          fill="#dcebfa"
          opacity="0.88"
        />
        <path d="M22 5.2 C48 4, 70 5.6, 84 7" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" opacity="0.84" />
      </svg>

      {/* Акуратний правий край — прозорі бурульки лише по самій зовнішній кромці */}
      <svg viewBox="0 0 132 44" className="absolute right-[-2px] top-0 w-[132px] h-[44px]">
        <SnowDefs snowGradId={`${sGrad}c`} iceBodyId={`${iBody}c`} iceRimId={`${iRim}c`} shadowId={`${sShad}c`} />
        <TransparentIcicle x={122} topY={10.5} width={5.4} length={27} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
        <TransparentIcicle x={112} topY={9.8} width={4.2} length={16} bodyGradId={`${iBody}c`} rimGradId={`${iRim}c`} />
        <path
          d="M130 10.4 C130 4.8, 121 2.4, 104 3 C82 3.8, 56 6.2, 28 7.8 C14 8.6, 6 9, 3 9.8 C28 10.8, 62 10.2, 92 10.8 C110 11.2, 120 12.6, 128 13 C129.6 13, 130 12, 130 10.4 Z"
          fill={`url(#${sGrad}c)`}
          filter={`url(#${sShad}c)`}
        />
        <path d="M118 4.8 C98 4, 72 6.2, 42 7.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
      </svg>
    </div>
  );
}