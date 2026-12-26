'use client';

import React, { useId } from 'react';

interface SnowFlakeConfig {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
  blur: number;
  color: string;
  anim: 'a' | 'b' | 'c';
  shape: 'dot' | 'crystal';
}

interface BlizzardStreakConfig {
  id: number;
  left: string;
  top: string;
  width: number;
  length: number;
  opacity: number;
  duration: number;
  delay: number;
}

interface SnowSparkleDot {
  left: string;
  bottom: string;
  size: number;
  delay: string;
}

const SNOW_PARTICLES: SnowFlakeConfig[] = [
  { id: 1, left: '3%', size: 6, opacity: 0.48, duration: 19, delay: -2, blur: 1, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 2, left: '6%', size: 15, opacity: 0.36, duration: 28, delay: -11, blur: 0, color: '#bae6fd', anim: 'b', shape: 'crystal' },
  { id: 3, left: '10%', size: 3, opacity: 0.55, duration: 14, delay: -6, blur: 0, color: '#ffffff', anim: 'c', shape: 'dot' },
  { id: 4, left: '13%', size: 9, opacity: 0.24, duration: 24, delay: -15, blur: 2, color: '#cffafe', anim: 'a', shape: 'dot' },
  { id: 5, left: '17%', size: 4, opacity: 0.5, duration: 16, delay: -4, blur: 0, color: '#e0f2fe', anim: 'b', shape: 'dot' },
  { id: 6, left: '21%', size: 2, opacity: 0.6, duration: 12, delay: -9, blur: 0, color: '#ffffff', anim: 'c', shape: 'dot' },
  { id: 7, left: '25%', size: 12, opacity: 0.28, duration: 26, delay: -18, blur: 0, color: '#a5f3fc', anim: 'a', shape: 'crystal' },
  { id: 8, left: '29%', size: 5, opacity: 0.4, duration: 18, delay: -1, blur: 1, color: '#ffffff', anim: 'b', shape: 'dot' },
  { id: 9, left: '33%', size: 3, opacity: 0.45, duration: 15, delay: -13, blur: 0, color: '#e0f2fe', anim: 'c', shape: 'dot' },
  { id: 10, left: '37%', size: 7, opacity: 0.22, duration: 23, delay: -7, blur: 2, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 11, left: '42%', size: 3, opacity: 0.52, duration: 13, delay: -10, blur: 0, color: '#cffafe', anim: 'b', shape: 'dot' },
  { id: 12, left: '46%', size: 4, opacity: 0.4, duration: 17, delay: -3, blur: 0.5, color: '#ffffff', anim: 'c', shape: 'dot' },
  { id: 13, left: '50%', size: 8, opacity: 0.2, duration: 25, delay: -19, blur: 2, color: '#bae6fd', anim: 'a', shape: 'dot' },
  { id: 14, left: '54%', size: 2.5, opacity: 0.55, duration: 14, delay: -5, blur: 0, color: '#ffffff', anim: 'b', shape: 'dot' },
  { id: 15, left: '58%', size: 5, opacity: 0.35, duration: 20, delay: -14, blur: 1, color: '#e0f2fe', anim: 'c', shape: 'dot' },
  { id: 16, left: '63%', size: 3, opacity: 0.48, duration: 15, delay: -8, blur: 0, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 17, left: '67%', size: 14, opacity: 0.26, duration: 29, delay: -21, blur: 0, color: '#a5f3fc', anim: 'b', shape: 'crystal' },
  { id: 18, left: '71%', size: 4, opacity: 0.46, duration: 16, delay: -2, blur: 0, color: '#ffffff', anim: 'c', shape: 'dot' },
  { id: 19, left: '75%', size: 10, opacity: 0.22, duration: 24, delay: -12, blur: 2, color: '#cffafe', anim: 'a', shape: 'dot' },
  { id: 20, left: '79%', size: 3, opacity: 0.58, duration: 13, delay: -6, blur: 0, color: '#e0f2fe', anim: 'b', shape: 'dot' },
  { id: 21, left: '83%', size: 6, opacity: 0.42, duration: 19, delay: -16, blur: 1, color: '#ffffff', anim: 'c', shape: 'dot' },
  { id: 22, left: '87%', size: 18, opacity: 0.3, duration: 31, delay: -9, blur: 0, color: '#e0f2fe', anim: 'a', shape: 'crystal' },
  { id: 23, left: '91%', size: 4, opacity: 0.52, duration: 15, delay: -4, blur: 0, color: '#ffffff', anim: 'b', shape: 'dot' },
  { id: 24, left: '95%', size: 8, opacity: 0.28, duration: 22, delay: -17, blur: 1.5, color: '#bae6fd', anim: 'c', shape: 'dot' },
  { id: 25, left: '5%', size: 3, opacity: 0.62, duration: 14, delay: -12, blur: 0, color: '#e0f2fe', anim: 'c', shape: 'dot' },
  { id: 26, left: '8%', size: 5, opacity: 0.38, duration: 21, delay: -5, blur: 1, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 27, left: '14%', size: 16, opacity: 0.28, duration: 30, delay: -23, blur: 0, color: '#e0f2fe', anim: 'c', shape: 'crystal' },
  { id: 28, left: '19%', size: 3, opacity: 0.5, duration: 16, delay: -11, blur: 0, color: '#ffffff', anim: 'b', shape: 'dot' },
  { id: 29, left: '28%', size: 2.5, opacity: 0.58, duration: 12, delay: -7, blur: 0, color: '#cffafe', anim: 'a', shape: 'dot' },
  { id: 30, left: '39%', size: 4.5, opacity: 0.34, duration: 20, delay: -18, blur: 0.5, color: '#ffffff', anim: 'b', shape: 'dot' },
  { id: 31, left: '52%', size: 3.5, opacity: 0.44, duration: 17, delay: -10, blur: 0, color: '#bae6fd', anim: 'c', shape: 'dot' },
  { id: 32, left: '61%', size: 6, opacity: 0.25, duration: 23, delay: -3, blur: 1.5, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 33, left: '74%', size: 2.5, opacity: 0.6, duration: 13, delay: -15, blur: 0, color: '#ffffff', anim: 'b', shape: 'dot' },
  { id: 34, left: '81%', size: 13, opacity: 0.3, duration: 27, delay: -4, blur: 0, color: '#cffafe', anim: 'c', shape: 'crystal' },
  { id: 35, left: '89%', size: 3, opacity: 0.56, duration: 14, delay: -19, blur: 0, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 36, left: '93%', size: 17, opacity: 0.26, duration: 32, delay: -14, blur: 0, color: '#bae6fd', anim: 'b', shape: 'crystal' },
  { id: 37, left: '97%', size: 3.5, opacity: 0.48, duration: 16, delay: -8, blur: 0, color: '#e0f2fe', anim: 'c', shape: 'dot' },
  { id: 38, left: '2%', size: 11, opacity: 0.22, duration: 26, delay: -20, blur: 2, color: '#a5f3fc', anim: 'b', shape: 'dot' },
  { id: 39, left: '96%', size: 5.5, opacity: 0.36, duration: 18, delay: -1, blur: 1, color: '#ffffff', anim: 'a', shape: 'dot' },
  { id: 40, left: '12%', size: 2, opacity: 0.54, duration: 15, delay: -22, blur: 0, color: '#ffffff', anim: 'c', shape: 'dot' },
];

// Діагональні пориви хуртовини на фоні
const BLIZZARD_STREAKS: BlizzardStreakConfig[] = [
  { id: 1, left: '-8%', top: '8%', width: 1.5, length: 24, opacity: 0.26, duration: 4.8, delay: -0.6 },
  { id: 2, left: '-4%', top: '26%', width: 2, length: 16, opacity: 0.2, duration: 6.2, delay: -2.4 },
  { id: 3, left: '4%', top: '-12%', width: 1.5, length: 28, opacity: 0.28, duration: 5.1, delay: -1.8 },
  { id: 4, left: '11%', top: '-6%', width: 1.5, length: 20, opacity: 0.18, duration: 7.4, delay: -3.5 },
  { id: 5, left: '16%', top: '-15%', width: 2, length: 26, opacity: 0.22, duration: 5.6, delay: -0.9 },
  { id: 6, left: '23%', top: '-8%', width: 1, length: 18, opacity: 0.3, duration: 4.2, delay: -2.9 },
  { id: 7, left: '29%', top: '-18%', width: 1.5, length: 30, opacity: 0.22, duration: 6.4, delay: -4.2 },
  { id: 8, left: '36%', top: '-10%', width: 1.5, length: 19, opacity: 0.25, duration: 5.3, delay: -1.3 },
  { id: 9, left: '44%', top: '-16%', width: 2, length: 22, opacity: 0.18, duration: 7.1, delay: -5.4 },
  { id: 10, left: '51%', top: '-9%', width: 1.5, length: 25, opacity: 0.27, duration: 4.6, delay: -0.4 },
  { id: 11, left: '58%', top: '-14%', width: 1, length: 16, opacity: 0.22, duration: 6.8, delay: -3.1 },
  { id: 12, left: '64%', top: '-6%', width: 1.5, length: 27, opacity: 0.29, duration: 5.0, delay: -2.2 },
  { id: 13, left: '72%', top: '-17%', width: 2, length: 21, opacity: 0.19, duration: 6.5, delay: -4.7 },
  { id: 14, left: '79%', top: '-11%', width: 1.5, length: 29, opacity: 0.24, duration: 4.9, delay: -1.6 },
  { id: 15, left: '85%', top: '-7%', width: 1, length: 17, opacity: 0.3, duration: 4.4, delay: -3.8 },
  { id: 16, left: '-12%', top: '46%', width: 1.5, length: 22, opacity: 0.21, duration: 5.8, delay: -2.6 },
  { id: 17, left: '-6%', top: '64%', width: 2, length: 18, opacity: 0.18, duration: 6.9, delay: -0.8 },
  { id: 18, left: '1%', top: '34%', width: 1.5, length: 25, opacity: 0.22, duration: 5.2, delay: -4.1 },
  { id: 19, left: '33%', top: '-20%', width: 1, length: 15, opacity: 0.26, duration: 4.3, delay: -2.0 },
  { id: 20, left: '47%', top: '-12%', width: 1.5, length: 26, opacity: 0.2, duration: 6.1, delay: -5.1 },
  { id: 21, left: '68%', top: '-15%', width: 1.5, length: 20, opacity: 0.25, duration: 4.7, delay: -1.1 },
  { id: 22, left: '88%', top: '-18%', width: 2, length: 24, opacity: 0.2, duration: 5.9, delay: -3.3 },
  { id: 23, left: '-10%', top: '18%', width: 1, length: 20, opacity: 0.28, duration: 4.5, delay: -1.5 },
  { id: 24, left: '19%', top: '-14%', width: 1.5, length: 23, opacity: 0.21, duration: 6.7, delay: -4.4 },
];

const BANK_SPARKLES: SnowSparkleDot[] = [
  { left: '4%', bottom: '18px', size: 2.5, delay: '0.3s' },
  { left: '11%', bottom: '25px', size: 3, delay: '1.8s' },
  { left: '19%', bottom: '14px', size: 2, delay: '0.9s' },
  { left: '27%', bottom: '21px', size: 3, delay: '2.5s' },
  { left: '35%', bottom: '12px', size: 2.5, delay: '1.2s' },
  { left: '44%', bottom: '22px', size: 2.5, delay: '0.4s' },
  { left: '53%', bottom: '16px', size: 3, delay: '2.1s' },
  { left: '62%', bottom: '24px', size: 2, delay: '1.5s' },
  { left: '70%', bottom: '14px', size: 3, delay: '0.7s' },
  { left: '78%', bottom: '20px', size: 2.5, delay: '2.8s' },
  { left: '86%', bottom: '26px', size: 3, delay: '1.1s' },
  { left: '94%', bottom: '19px', size: 2.5, delay: '0.2s' },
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

function TinySnowflakeSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke={color} strokeWidth="1.3" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="3.3" y1="7" x2="20.7" y2="17" />
        <line x1="20.7" y1="7" x2="3.3" y2="17" />
        <path d="M9.5 5.2 L12 7.5 L14.5 5.2" />
        <path d="M9.5 18.8 L12 16.5 L14.5 18.8" />
        <path d="M5.2 10.6 L8.1 10.1 L7.6 7.1" />
        <path d="M18.8 13.4 L15.9 13.9 L16.4 16.9" />
        <path d="M16.4 7.1 L15.9 10.1 L18.8 10.6" />
        <path d="M7.6 16.9 L8.1 13.9 L5.2 13.4" />
      </g>
    </svg>
  );
}

function FourPointStarSvg({
  size,
  color = '#e0f2fe',
  glowColor = 'rgba(103, 232, 249, 0.75)',
}: {
  size: number;
  color?: string;
  glowColor?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ filter: `drop-shadow(0 0 4px ${glowColor})` }}
    >
      <path
        d="M12 1 L13.7 10.3 L23 12 L13.7 13.7 L12 23 L10.3 13.7 L1 12 L10.3 10.3 Z"
        fill={color}
      />
    </svg>
  );
}

function GlassBauble({
  size,
  tone,
}: {
  size: number;
  tone: 'silver' | 'cyan' | 'violet';
}) {
  const palette = {
    silver: {
      bg: 'radial-gradient(circle at 32% 30%, #ffffff 0%, #cbd5e1 42%, #475569 100%)',
      glow: '0 0 10px rgba(226, 232, 240, 0.45)',
      cap: '#cbd5e1',
    },
    cyan: {
      bg: 'radial-gradient(circle at 32% 30%, #ecfeff 0%, #67e8f9 45%, #0e7490 100%)',
      glow: '0 0 12px rgba(34, 211, 238, 0.55)',
      cap: '#a5f3fc',
    },
    violet: {
      bg: 'radial-gradient(circle at 32% 30%, #f5f3ff 0%, #c4b5fd 45%, #5b21b6 100%)',
      glow: '0 0 12px rgba(167, 139, 250, 0.55)',
      cap: '#ddd6fe',
    },
  }[tone];

  return (
    <div className="relative flex flex-col items-center">
      <div
        style={{
          width: Math.max(4, Math.round(size * 0.34)),
          height: 3,
          backgroundColor: palette.cap,
          borderRadius: 1,
          opacity: 0.85,
        }}
      />
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '9999px',
          background: palette.bg,
          boxShadow: palette.glow,
        }}
      />
    </div>
  );
}

/**
 * Загальний фон зі снігом і діагональною хуртовиною (для обох розділів і входу)
 */
export function WinterBackground() {
  return (
    <>
      <style>{`
        @keyframes winter-snow-fall-a {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); }
          50% { transform: translate3d(26px, 50vh, 0) rotate(90deg); }
          100% { transform: translate3d(-16px, 112vh, 0) rotate(180deg); }
        }
        @keyframes winter-snow-fall-b {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); }
          50% { transform: translate3d(-24px, 50vh, 0) rotate(-100deg); }
          100% { transform: translate3d(18px, 112vh, 0) rotate(-200deg); }
        }
        @keyframes winter-snow-fall-c {
          0% { transform: translate3d(0, -10vh, 0); }
          35% { transform: translate3d(18px, 35vh, 0); }
          70% { transform: translate3d(-18px, 75vh, 0); }
          100% { transform: translate3d(8px, 112vh, 0); }
        }
        @keyframes winter-blizzard-streak {
          0% { transform: translate3d(-12vw, -12vh, 0) rotate(-26deg); }
          100% { transform: translate3d(52vw, 118vh, 0) rotate(-26deg); }
        }
        @keyframes winter-gust-sweep {
          0% { transform: translate3d(-45%, -8%, 0) skewX(-22deg); opacity: 0; }
          18% { opacity: 1; }
          82% { opacity: 0.9; }
          100% { transform: translate3d(145%, 16%, 0) skewX(-22deg); opacity: 0; }
        }
        @keyframes winter-ground-mist {
          0% { transform: translate3d(-25%, 0, 0); }
          100% { transform: translate3d(25%, 0, 0); }
        }
        @keyframes winter-snowbank-grow-back {
          0% { transform: scaleY(0.58); }
          100% { transform: scaleY(1); }
        }
        @keyframes winter-snowbank-grow-front {
          0% { transform: scaleY(0.45); }
          100% { transform: scaleY(1); }
        }
        @keyframes winter-sway {
          0%, 100% { transform: rotate(-2.5deg); }
          50% { transform: rotate(2.5deg); }
        }
        @keyframes winter-sway-alt {
          0%, 100% { transform: rotate(2.2deg); }
          50% { transform: rotate(-2.2deg); }
        }
        @keyframes winter-twinkle {
          0%, 100% { opacity: 0.3; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes winter-ribbon-breathe {
          0%, 100% { opacity: 0.78; }
          50% { opacity: 1; }
        }
        @keyframes winter-ribbon-flow {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes winter-star-pulse {
          0%, 100% { opacity: 0.88; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.09); }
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
            padding-top: 3.5rem;
          }
          .winter-tree-slot-calendar > svg {
            width: 240px;
            height: auto;
          }
        }
        @media (min-width: 1700px) {
          .winter-tree-slot-calendar {
            position: fixed;
            right: 18px;
            bottom: 48px;
            margin-top: 0;
            padding-top: 0;
            z-index: 0;
          }
          .winter-tree-slot-calendar > svg {
            width: 265px;
          }
        }
        @media (min-width: 1840px) {
          .winter-tree-slot-calendar {
            right: 36px;
            bottom: 48px;
          }
          .winter-tree-slot-calendar > svg {
            width: 300px;
          }
        }
        .winter-tree-slot-admin {
          display: flex;
          justify-content: center;
          pointer-events: none;
          user-select: none;
          margin-top: 1rem;
          margin-bottom: -2.75rem;
        }
        .winter-tree-slot-admin > svg {
          width: 195px;
          height: auto;
        }
        @media (min-width: 640px) {
          .winter-tree-slot-admin {
            justify-content: flex-end;
            padding-right: 0.75rem;
          }
          .winter-tree-slot-admin > svg {
            width: 225px;
          }
        }
        @media (min-width: 1280px) {
          .winter-tree-slot-admin > svg {
            width: 250px;
          }
        }
        .winter-bank-back {
          transform-origin: bottom center;
          animation: winter-snowbank-grow-back 30s ease-out forwards;
        }
        .winter-bank-front {
          transform-origin: bottom center;
          animation: winter-snowbank-grow-front 42s ease-out forwards;
        }
        .winter-ground-mist-layer {
          animation: winter-ground-mist 14s ease-in-out infinite alternate;
        }
        @media (prefers-reduced-motion: reduce) {
          .winter-flake,
          .winter-blizzard-streak,
          .winter-gust-band,
          .winter-ornament-sway,
          .winter-ornament-sway-alt,
          .winter-svg-twinkle,
          .winter-dot-twinkle,
          .winter-tree-star,
          .winter-ribbon-anim,
          .winter-bank-back,
          .winter-bank-front,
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
            'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(34, 211, 238, 0.065) 0%, transparent 70%), radial-gradient(ellipse 45% 45% at 10% 85%, rgba(99, 102, 241, 0.055) 0%, transparent 70%), radial-gradient(ellipse 48% 45% at 92% 78%, rgba(34, 211, 238, 0.065) 0%, transparent 70%)',
        }}
      >
        {/* Пориви морозного туману (хуртовина) */}
        <div
          className="winter-gust-band absolute top-[8%] left-0 w-[46vw] h-[34vh] rounded-full blur-[48px]"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(186, 230, 253, 0.065) 50%, transparent 100%)',
            animation: 'winter-gust-sweep 17s linear -2s infinite',
          }}
        />
        <div
          className="winter-gust-band absolute top-[44%] left-0 w-[52vw] h-[30vh] rounded-full blur-[54px]"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(165, 243, 252, 0.055) 50%, transparent 100%)',
            animation: 'winter-gust-sweep 23s linear -11s infinite',
          }}
        />
        <div
          className="winter-gust-band absolute bottom-[6%] left-0 w-[58vw] h-[22vh] rounded-full blur-[42px]"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(224, 242, 254, 0.07) 50%, transparent 100%)',
            animation: 'winter-gust-sweep 14s linear -6s infinite',
          }}
        />

        {/* Діагональні штрихи заметілі */}
        {BLIZZARD_STREAKS.map((b) => (
          <div
            key={`bliz-${b.id}`}
            className="winter-blizzard-streak absolute rounded-full"
            style={{
              left: b.left,
              top: b.top,
              width: b.width,
              height: b.length,
              opacity: b.opacity,
              background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(224,242,254,0.85) 55%, rgba(186,230,253,0.15) 100%)',
              animation: `winter-blizzard-streak ${b.duration}s linear ${b.delay}s infinite`,
            }}
          />
        ))}

        {/* М'який сніг і візерунчасті сніжинки */}
        {SNOW_PARTICLES.map((p) => (
          <div
            key={p.id}
            className="winter-flake absolute -top-8"
            style={{
              left: p.left,
              opacity: p.opacity,
              filter: p.blur ? `blur(${p.blur}px)` : undefined,
              animation: `winter-snow-fall-${p.anim} ${p.duration}s linear ${p.delay}s infinite`,
            }}
          >
            {p.shape === 'crystal' ? (
              <TinySnowflakeSvg size={p.size} color={p.color} />
            ) : (
              <div
                style={{
                  width: p.size,
                  height: p.size,
                  borderRadius: '9999px',
                  backgroundColor: p.color,
                  boxShadow: p.size >= 5 ? `0 0 ${p.size + 2}px rgba(186, 230, 253, 0.55)` : undefined,
                }}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * Сніговий намет, що плавно накопичується прямо над лінією футера
 */
export function WinterSnowBank() {
  const uid = useId().replace(/:/g, '');
  const backGradId = `bankBack-${uid}`;
  const frontGradId = `bankFront-${uid}`;
  const rimGlowId = `bankRim-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute bottom-full inset-x-0 h-[44px] overflow-hidden z-20"
    >
      {/* Низова поземка вздовж замету */}
      <div
        className="winter-ground-mist-layer absolute bottom-0 -left-1/4 w-[150%] h-[28px] blur-[14px]"
        style={{
          background:
            'radial-gradient(ellipse 35% 100% at 22% 100%, rgba(186,230,253,0.16) 0%, transparent 72%), radial-gradient(ellipse 40% 100% at 68% 100%, rgba(224,242,254,0.14) 0%, transparent 72%)',
        }}
      />

      {/* Задній шар кучугур */}
      <svg
        viewBox="0 0 1440 44"
        preserveAspectRatio="none"
        className="winter-bank-back absolute bottom-0 inset-x-0 w-full h-[44px]"
      >
        <defs>
          <linearGradient id={backGradId} x1="0" y1="0" x2="0" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#64748b" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#1e293b" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path
          d="M0 44 L0 21 C75 11, 145 14, 235 23 C335 32, 410 15, 515 16 C610 17, 680 28, 785 20 C885 12, 975 26, 1080 18 C1180 10, 1275 8, 1365 14 C1402 16, 1425 18, 1440 20 L1440 44 Z"
          fill={`url(#${backGradId})`}
        />
      </svg>

      {/* Передній пухкий шар снігу, що підростає */}
      <svg
        viewBox="0 0 1440 44"
        preserveAspectRatio="none"
        className="winter-bank-front absolute bottom-0 inset-x-0 w-full h-[40px]"
      >
        <defs>
          <linearGradient id={frontGradId} x1="0" y1="4" x2="0" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.96" />
            <stop offset="38%" stopColor="#dbeafe" stopOpacity="0.88" />
            <stop offset="78%" stopColor="#94a3b8" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#334155" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id={rimGlowId} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.7" />
            <stop offset="28%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="65%" stopColor="#bae6fd" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <path
          d="M0 44 L0 26 C55 18, 118 14, 190 22 C265 30, 340 27, 415 21 C495 14, 565 28, 650 25 C730 22, 800 13, 885 20 C975 28, 1055 24, 1135 17 C1210 11, 1285 9, 1360 15 C1400 18, 1425 22, 1440 24 L1440 44 Z"
          fill={`url(#${frontGradId})`}
        />
        <path
          d="M0 26 C55 18, 118 14, 190 22 C265 30, 340 27, 415 21 C495 14, 565 28, 650 25 C730 22, 800 13, 885 20 C975 28, 1055 24, 1135 17 C1210 11, 1285 9, 1360 15 C1400 18, 1425 22, 1440 24"
          stroke={`url(#${rimGlowId})`}
          strokeWidth="1.6"
          fill="none"
        />
      </svg>

      {/* Крихітні круглі кришталеві іскри на снігу */}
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
            boxShadow: '0 0 6px rgba(186, 230, 253, 0.9)',
          }}
        />
      ))}
    </div>
  );
}

/**
 * Світлова мінімалістична ялинка (спіральні лінії та іскри) для календаря і Тімлідської
 */
export function GlowingWinterTree({ placement = 'calendar' }: { placement?: 'calendar' | 'admin' }) {
  const uid = useId().replace(/:/g, '');
  const ribbonGradId = `winterRibbon-${uid}`;
  const ribbonAltGradId = `winterRibbonAlt-${uid}`;
  const glowFilterId = `winterGlow-${uid}`;
  const starGlowId = `winterStarGlow-${uid}`;
  const baseGlowId = `winterBaseGlow-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={placement === 'admin' ? 'winter-tree-slot-admin' : 'winter-tree-slot-calendar'}
    >
      <svg
        viewBox="0 0 280 385"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: 'visible' }}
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
          <radialGradient id={starGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="35%" stopColor="#a5f3fc" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={baseGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0b0f19" stopOpacity="0" />
          </radialGradient>
          <filter id={glowFilterId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <ellipse cx="140" cy="340" rx="115" ry="26" fill={`url(#${baseGlowId})`} />

        <path
          d="M140 52 L236 332 Q140 356 44 332 Z"
          fill={`url(#${baseGlowId})`}
          opacity="0.32"
        />

        <g opacity="0.34" stroke={`url(#${ribbonAltGradId})`} strokeWidth="2.4" strokeLinecap="round">
          <path d="M152 104 C178 110, 174 128, 122 134" />
          <path d="M164 176 C198 180, 198 202, 112 210" />
          <path d="M184 256 C226 258, 224 282, 92 292" />
        </g>

        <g filter={`url(#${glowFilterId})`} className="winter-ribbon-anim" style={{ animation: 'winter-ribbon-breathe 4.4s ease-in-out infinite' }}>
          <path
            d="M140 60 C122 72, 114 96, 152 104"
            stroke={`url(#${ribbonGradId})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M118 134 C92 142, 102 172, 164 176"
            stroke={`url(#${ribbonGradId})`}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d="M102 210 C66 220, 86 254, 184 256"
            stroke={`url(#${ribbonGradId})`}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d="M82 292 C34 306, 56 342, 198 338 C232 337, 250 326, 236 312"
            stroke={`url(#${ribbonGradId})`}
            strokeWidth="5"
            strokeLinecap="round"
          />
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

/**
 * Мінімалістичний іній та підвісні прикраси (для карток розділу календаря відпусток)
 */
export function FrostedCardOverlay({
  variant,
  hangBottom = false,
}: {
  variant: 'balanceLeft' | 'balanceRight' | 'calendar' | 'form' | 'myRequests';
  hangBottom?: boolean;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0"
        style={{
          boxShadow:
            'inset 0 1px 0 0 rgba(186, 230, 253, 0.45), inset 0 14px 28px -18px rgba(103, 232, 249, 0.28)',
          background:
            variant === 'calendar'
              ? 'radial-gradient(ellipse 35% 18% at 0% 0%, rgba(186, 230, 253, 0.14) 0%, transparent 70%), radial-gradient(ellipse 35% 18% at 100% 0%, rgba(186, 230, 253, 0.12) 0%, transparent 70%)'
              : 'radial-gradient(ellipse 55% 45% at 100% 0%, rgba(186, 230, 253, 0.17) 0%, transparent 72%), radial-gradient(ellipse 30% 35% at 0% 0%, rgba(165, 243, 252, 0.08) 0%, transparent 72%)',
        }}
      />

      {variant === 'balanceLeft' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3 z-10">
          <div className="winter-ornament-sway flex flex-col items-center">
            <div className="w-px h-7 bg-gradient-to-b from-cyan-100/70 to-white/40" />
            <GlassBauble size={12} tone="silver" />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.5s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/60 to-cyan-200/35" />
            <TinySnowflakeSvg size={18} color="#e0f2fe" />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2.7s' }}>
            <div className="w-px h-10 bg-gradient-to-b from-cyan-100/50 to-white/30" />
            <FourPointStarSvg size={13} color="#ffffff" />
          </div>
        </div>
      )}

      {variant === 'balanceRight' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3.5 z-10">
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.8s' }}>
            <div className="w-px h-6 bg-gradient-to-b from-cyan-100/60 to-white/30" />
            <FourPointStarSvg size={12} color="#e0f2fe" />
          </div>
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-2s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-cyan-100/65 to-cyan-200/40" />
            <TinySnowflakeSvg size={17} color="#cffafe" />
          </div>
          <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-3.1s' }}>
            <div className="w-px h-10 bg-gradient-to-b from-cyan-100/65 to-purple-200/35" />
            <GlassBauble size={14} tone="violet" />
          </div>
        </div>
      )}

      {variant === 'calendar' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[42px] left-5 hidden sm:flex z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-cyan-200/65 to-white/30" />
            <TinySnowflakeSvg size={22} color="#bae6fd" />
          </div>
        </div>
      )}

      {variant === 'form' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-4 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/70 to-white/35" />
            <FourPointStarSvg size={15} color="#f0f9ff" />
          </div>
        </div>
      )}

      {hangBottom && (
        <div aria-hidden="true" className="pointer-events-none select-none hidden xl:flex items-start justify-between w-full px-6 absolute top-full left-0 z-10">
          <div className="flex items-start gap-2.5">
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.7s' }}>
              <div className="w-px h-10 bg-gradient-to-b from-cyan-200/60 to-white/35" />
              <GlassBauble size={14} tone="silver" />
            </div>
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
              <div className="w-px h-6 bg-gradient-to-b from-cyan-200/55 to-cyan-100/35" />
              <TinySnowflakeSvg size={20} color="#bae6fd" />
            </div>
          </div>
          <div className="flex items-start gap-2">
            <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-2.9s' }}>
              <div className="w-px h-5 bg-gradient-to-b from-cyan-200/55 to-white/30" />
              <FourPointStarSvg size={10} color="#e0f2fe" />
            </div>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.1s' }}>
              <div className="w-px h-9 bg-gradient-to-b from-purple-200/55 to-purple-200/35" />
              <GlassBauble size={15} tone="violet" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Унікальні снігові шапки та бурульки для кожної з 4 карток Тімлідської (без повторів і без накладання на кнопки)
 */
export function SnowCapOverlay({
  variant,
}: {
  variant: 'leads' | 'whitelist' | 'employees' | 'requests';
}) {
  const uid = useId().replace(/:/g, '');
  const snowGradId = `snowCap-${uid}`;
  const iceGradId = `icicle-${uid}`;

  const sharedDefs = (
    <defs>
      <linearGradient id={snowGradId} x1="0" y1="0" x2="0" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="62%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id={iceGradId} x1="0" y1="9" x2="0" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.94" />
        <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.18" />
      </linearGradient>
    </defs>
  );

  if (variant === 'leads') {
    return (
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 flex justify-between items-start">
        <svg viewBox="0 0 185 32" fill="none" className="w-[148px] sm:w-[185px] h-auto -ml-[1px]">
          {sharedDefs}
          <path d="M7 13 L11.5 13 L9.1 30 Z" fill={`url(#${iceGradId})`} />
          <path d="M16 12 L19.6 12 L17.7 23 Z" fill={`url(#${iceGradId})`} opacity="0.82" />
          <path d="M29 12 L31.6 12 L30.2 19 Z" fill={`url(#${iceGradId})`} opacity="0.65" />
          <path
            d="M1 12 C1 6.5, 8 2.5, 22 2.5 C34 2.5, 42 0.8, 58 2 C78 3.5, 96 6.2, 118 6 C140 5.8, 162 7.5, 180 10.5 C160 11.8, 134 11.6, 110 12.2 C86 12.8, 66 10.8, 48 12.5 C32 14, 18 11.8, 6 15.5 C2.5 16.5, 1 15, 1 12 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))' }}
          />
          <path d="M11 5.5 C28 3.2, 54 2.8, 88 5.2 C112 6.8, 140 7.2, 162 8.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.92" />
          <circle cx="44" cy="4" r="1.4" fill="#ffffff" className="winter-svg-twinkle" style={{ animationDelay: '0.4s' }} />
        </svg>

        <svg viewBox="0 0 130 24" fill="none" className="w-[100px] sm:w-[130px] h-auto -mr-[1px]">
          {sharedDefs}
          <path d="M118 11 L122 11 L120 22 Z" fill={`url(#${iceGradId})`} opacity="0.86" />
          <path d="M107 10.5 L109.6 10.5 L108.2 17 Z" fill={`url(#${iceGradId})`} opacity="0.62" />
          <path
            d="M129 11 C129 6, 122 3.2, 108 3.5 C92 3.8, 76 5.5, 58 6.8 C38 8, 18 8.5, 6 10.2 C24 11.2, 48 11, 74 11.5 C94 12, 110 10.8, 123 13.5 C127 14.2, 129 13, 129 11 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.42))' }}
          />
          <path d="M119 5.8 C102 4.4, 78 5.8, 44 7.8" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.88" />
        </svg>
      </div>
    );
  }

  if (variant === 'whitelist') {
    return (
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 flex items-start justify-between">
        <svg viewBox="0 0 120 22" fill="none" className="w-[95px] sm:w-[120px] h-auto -ml-[1px]">
          {sharedDefs}
          <path d="M9 11 L12.2 11 L10.5 20 Z" fill={`url(#${iceGradId})`} opacity="0.72" />
          <path
            d="M1 10.8 C1 6, 7 3.8, 20 4.2 C36 4.6, 52 7, 74 7.2 C92 7.4, 108 8.6, 116 10.4 C96 11.2, 70 11, 46 11.4 C28 11.6, 14 10.5, 4 13.2 C1.8 13.8, 1 12.6, 1 10.8 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.4))' }}
          />
          <path d="M12 6.2 C30 5.5, 58 7.5, 86 8.2" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
        </svg>

        <svg viewBox="0 0 96 14" fill="none" className="hidden sm:block w-[96px] h-auto ml-auto mr-8 mt-[2px]">
          {sharedDefs}
          <path
            d="M3 9 C18 3.2, 42 2.2, 66 4.5 C80 5.8, 88 7.2, 93 9.2 C72 10.2, 34 10.2, 3 9 Z"
            fill="#e2e8f0"
            opacity="0.92"
            style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.35))' }}
          />
          <path d="M18 5.8 C38 3.8, 62 4.8, 78 6.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
        </svg>

        <svg viewBox="0 0 190 32" fill="none" className="w-[150px] sm:w-[190px] h-auto -mr-[1px]">
          {sharedDefs}
          <path d="M179 12 L183.5 12 L181.2 30 Z" fill={`url(#${iceGradId})`} />
          <path d="M168 11.5 L172 11.5 L170 24 Z" fill={`url(#${iceGradId})`} opacity="0.88" />
          <path d="M155 11.5 L158.2 11.5 L156.5 19.5 Z" fill={`url(#${iceGradId})`} opacity="0.7" />
          <path d="M139 11 L141.5 11 L140.2 17 Z" fill={`url(#${iceGradId})`} opacity="0.55" />
          <path
            d="M189 12.2 C189 6.2, 181 2.2, 166 2.5 C152 2.8, 144 0.8, 126 2.2 C106 3.8, 88 6.8, 66 6.2 C44 5.6, 22 7.8, 6 10.5 C28 11.8, 56 11.5, 84 12 C110 12.4, 134 10.6, 152 12.5 C166 13.8, 176 12.6, 185 15.8 C187.8 16.6, 189 15, 189 12.2 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))' }}
          />
          <path d="M178 5.2 C158 3, 132 2.8, 102 5.4 C78 7, 50 7.2, 26 8.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.9" />
          <circle cx="144" cy="3.8" r="1.5" fill="#ffffff" className="winter-svg-twinkle" style={{ animationDelay: '1.6s' }} />
        </svg>
      </div>
    );
  }

  if (variant === 'employees') {
    return (
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 flex items-start justify-between">
        <svg viewBox="0 0 215 34" fill="none" className="w-[155px] sm:w-[215px] h-auto -ml-[1px]">
          {sharedDefs}
          <path d="M6 13 L10.8 13 L8.3 32 Z" fill={`url(#${iceGradId})`} />
          <path d="M16 12 L20 12 L17.9 25 Z" fill={`url(#${iceGradId})`} opacity="0.86" />
          <path d="M31 12 L34 12 L32.4 20 Z" fill={`url(#${iceGradId})`} opacity="0.65" />
          <path d="M48 11.5 L50.4 11.5 L49.2 17 Z" fill={`url(#${iceGradId})`} opacity="0.52" />
          <path
            d="M1 12.5 C1 6.2, 9 2.2, 24 2.5 C38 2.8, 48 0.6, 68 2 C92 3.8, 114 6.8, 138 5.8 C162 4.8, 188 7, 210 10.6 C184 12, 154 11.8, 126 12.4 C96 13, 72 10.8, 50 12.8 C32 14.5, 16 12.2, 5 16 C2 16.8, 1 15.2, 1 12.5 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))' }}
          />
          <path d="M12 5.4 C36 2.8, 66 2.4, 102 5 C132 6.8, 164 6.6, 190 8.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.92" />
          <circle cx="62" cy="3.6" r="1.4" fill="#ffffff" className="winter-svg-twinkle" style={{ animationDelay: '0.9s' }} />
        </svg>

        {/* Зміщена вліво від центру хвиляста кучугура */}
        <svg viewBox="0 0 210 22" fill="none" className="hidden md:block w-[210px] h-auto mr-auto ml-8 lg:ml-24 mt-[1px]">
          {sharedDefs}
          <path d="M48 11 L51 11 L49.4 19 Z" fill={`url(#${iceGradId})`} opacity="0.62" />
          <path d="M132 11.5 L134.5 11.5 L133.2 17.5 Z" fill={`url(#${iceGradId})`} opacity="0.5" />
          <path
            d="M3 10.5 C26 4.2, 58 2, 92 4.5 C122 6.8, 148 3, 176 5.6 C194 7.2, 202 8.8, 207 10.8 C176 12, 138 11.2, 104 12 C68 12.8, 32 11.8, 3 10.5 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.35))' }}
          />
          <path d="M22 6.4 C54 3.4, 96 5.6, 144 4.8 C168 4.4, 186 6.8, 196 8.2" stroke="#ffffff" strokeWidth="1.25" strokeLinecap="round" opacity="0.88" />
        </svg>

        {/* Невеликий пухкий акцент ближче до правого центру */}
        <svg viewBox="0 0 92 14" fill="none" className="hidden lg:block w-[92px] h-auto mr-16 mt-[2px]">
          <path
            d="M4 9.2 C22 3.5, 48 2.8, 70 5.5 C80 6.8, 86 7.8, 89 9.5 C66 10.4, 28 10.2, 4 9.2 Z"
            fill="#e2e8f0"
            opacity="0.86"
            style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.32))' }}
          />
        </svg>

        <svg viewBox="0 0 175 28" fill="none" className="w-[130px] sm:w-[175px] h-auto -mr-[1px]">
          {sharedDefs}
          <path d="M164 11.5 L168.5 11.5 L166.2 26 Z" fill={`url(#${iceGradId})`} />
          <path d="M153 11 L156.2 11 L154.5 21 Z" fill={`url(#${iceGradId})`} opacity="0.82" />
          <path d="M138 11 L140.4 11 L139.2 16.5 Z" fill={`url(#${iceGradId})`} opacity="0.6" />
          <path
            d="M174 11.6 C174 6, 166 2.8, 152 3 C136 3.2, 124 4.8, 104 5.5 C80 6.4, 52 7, 26 8.2 C14 8.8, 7 9.6, 3 10.8 C28 11.6, 58 11.4, 88 11.8 C116 12.2, 140 10.8, 156 12.4 C165 13.4, 170 13.8, 173 14.5 C174 14.5, 174 13, 174 11.6 Z"
            fill={`url(#${snowGradId})`}
            style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.42))' }}
          />
          <path d="M164 5.2 C142 3.8, 114 5.6, 78 6.4 C50 7, 28 7.8, 14 8.8" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.88" />
        </svg>
      </div>
    );
  }

  // variant === 'requests' — права сторона над кнопками зроблена максимально тонкою й чистою
  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[9px] z-20 flex items-start justify-between">
      <svg viewBox="0 0 230 34" fill="none" className="w-[165px] sm:w-[230px] h-auto -ml-[1px]">
        {sharedDefs}
        <path d="M7 13 L12 13 L9.4 31 Z" fill={`url(#${iceGradId})`} />
        <path d="M18 12.5 L22 12.5 L19.9 25 Z" fill={`url(#${iceGradId})`} opacity="0.85" />
        <path d="M34 12 L37.2 12 L35.5 21 Z" fill={`url(#${iceGradId})`} opacity="0.68" />
        <path d="M56 11.5 L58.4 11.5 L57.2 17 Z" fill={`url(#${iceGradId})`} opacity="0.52" />
        <path
          d="M1 12.8 C1 6.5, 9 2.5, 26 2.5 C42 2.5, 56 0.8, 78 2.2 C104 4, 128 6.5, 152 6 C178 5.5, 204 7.6, 224 10.6 C196 12, 164 11.8, 134 12.4 C104 13, 76 11, 52 12.8 C34 14.2, 18 12.4, 6 16 C2.2 17, 1 15.2, 1 12.8 Z"
          fill={`url(#${snowGradId})`}
          style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))' }}
        />
        <path d="M14 5.6 C40 3, 72 2.8, 110 5.4 C142 7.2, 174 6.8, 202 8.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.92" />
        <circle cx="80" cy="4.2" r="1.4" fill="#ffffff" className="winter-svg-twinkle" style={{ animationDelay: '2.1s' }} />
      </svg>

      {/* Легка смужка правіше центру — не збігається з верхньою карткою */}
      <svg viewBox="0 0 145 14" fill="none" className="hidden md:block w-[145px] h-auto ml-auto mr-16 lg:mr-36 mt-[2px]">
        <path
          d="M3 9.2 C24 3.4, 56 2.8, 86 5 C112 6.8, 130 6.2, 142 9.4 C112 10.6, 52 10.8, 3 9.2 Z"
          fill="#e2e8f0"
          opacity="0.9"
          style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.34))' }}
        />
        <path d="M24 5.8 C54 3.8, 92 5.6, 122 6.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.86" />
      </svg>

      {/* Тонка акуратна шапка над правим кутом — НЕ накриває кнопки «Вхідні» / «Погоджені» */}
      <svg viewBox="0 0 165 20" fill="none" className="w-[120px] sm:w-[165px] h-auto -mr-[1px]">
        {sharedDefs}
        <path d="M155 10.5 L158.6 10.5 L156.8 18.5 Z" fill={`url(#${iceGradId})`} opacity="0.88" />
        <path d="M145 10 L147.6 10 L146.3 15.5 Z" fill={`url(#${iceGradId})`} opacity="0.65" />
        <path
          d="M164 10 C164 5.2, 157 2.8, 142 3 C124 3.2, 102 4.8, 76 5.8 C48 6.8, 22 7.5, 4 9.6 C32 10.6, 68 10.4, 104 10.8 C132 11, 149 9.8, 160 12 C162.8 12.6, 164 11.6, 164 10 Z"
          fill={`url(#${snowGradId})`}
          style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.4))' }}
        />
        <path d="M154 5 C132 3.8, 102 5.4, 64 6.5 C38 7.2, 20 8, 10 8.8" stroke="#ffffff" strokeWidth="1.25" strokeLinecap="round" opacity="0.9" />
      </svg>
    </div>
  );
}