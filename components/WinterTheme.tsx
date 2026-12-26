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
 * Загальний фон зі снігом і CSS-анімаціями (для обох розділів порталу)
 */
export function WinterBackground() {
  return (
    <>
      <style>{`
        @keyframes winter-snow-fall-a {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); }
          50% { transform: translate3d(22px, 50vh, 0) rotate(90deg); }
          100% { transform: translate3d(-14px, 112vh, 0) rotate(180deg); }
        }
        @keyframes winter-snow-fall-b {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); }
          50% { transform: translate3d(-24px, 50vh, 0) rotate(-100deg); }
          100% { transform: translate3d(16px, 112vh, 0) rotate(-200deg); }
        }
        @keyframes winter-snow-fall-c {
          0% { transform: translate3d(0, -10vh, 0); }
          35% { transform: translate3d(16px, 35vh, 0); }
          70% { transform: translate3d(-18px, 75vh, 0); }
          100% { transform: translate3d(6px, 112vh, 0); }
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
        .winter-tree-star {
          transform-box: fill-box;
          transform-origin: center;
          animation: winter-star-pulse 3.6s ease-in-out infinite;
        }
        .winter-tree-slot {
          display: none;
          pointer-events: none;
          user-select: none;
        }
        @media (min-width: 1280px) {
          .winter-tree-slot {
            display: flex;
            justify-content: center;
            margin-top: 3.5rem;
          }
          .winter-tree-slot > svg {
            width: 240px;
            height: auto;
          }
        }
        @media (min-width: 1700px) {
          .winter-tree-slot {
            position: fixed;
            right: 18px;
            bottom: 24px;
            margin-top: 0;
            z-index: 0;
          }
          .winter-tree-slot > svg {
            width: 265px;
          }
        }
        @media (min-width: 1840px) {
          .winter-tree-slot {
            right: 36px;
            bottom: 28px;
          }
          .winter-tree-slot > svg {
            width: 300px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .winter-flake,
          .winter-ornament-sway,
          .winter-ornament-sway-alt,
          .winter-svg-twinkle,
          .winter-tree-star,
          .winter-ribbon-anim {
            animation: none !important;
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(34, 211, 238, 0.06) 0%, transparent 70%), radial-gradient(ellipse 40% 45% at 10% 85%, rgba(99, 102, 241, 0.05) 0%, transparent 70%), radial-gradient(ellipse 45% 45% at 92% 78%, rgba(34, 211, 238, 0.06) 0%, transparent 70%)',
        }}
      >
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
 * Світлова мінімалістична ялинка (спіральні лінії та іскри) для правої зони
 */
export function GlowingWinterTree() {
  const uid = useId().replace(/:/g, '');
  const ribbonGradId = `winterRibbon-${uid}`;
  const ribbonAltGradId = `winterRibbonAlt-${uid}`;
  const glowFilterId = `winterGlow-${uid}`;
  const starGlowId = `winterStarGlow-${uid}`;
  const baseGlowId = `winterBaseGlow-${uid}`;

  return (
    <div aria-hidden="true" className="winter-tree-slot">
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

        {/* М'яке світіння під ялинкою */}
        <ellipse cx="140" cy="340" rx="115" ry="26" fill={`url(#${baseGlowId})`} />

        {/* Легкий конус-підсвітка */}
        <path
          d="M140 52 L236 332 Q140 356 44 332 Z"
          fill={`url(#${baseGlowId})`}
          opacity="0.32"
        />

        {/* Задні витки спіралі (глибина) */}
        <g opacity="0.34" stroke={`url(#${ribbonAltGradId})`} strokeWidth="2.4" strokeLinecap="round">
          <path d="M152 104 C178 110, 174 128, 122 134" />
          <path d="M164 176 C198 180, 198 202, 112 210" />
          <path d="M184 256 C226 258, 224 282, 92 292" />
        </g>

        {/* Основні світлові стрічки з неоновим сяйвом */}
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

          {/* Другий тонкий переплетений промінь */}
          <path
            d="M140 66 C160 80, 164 98, 124 114 C102 124, 114 148, 168 156 C194 160, 186 184, 104 196 C68 202, 82 230, 188 238 C228 242, 224 268, 86 280 C40 284, 46 316, 176 324 C218 327, 240 318, 242 308"
            stroke={`url(#${ribbonAltGradId})`}
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.88"
          />
        </g>

        {/* Тонке біле ядро та рухома іскра вздовж спіралі */}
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

        {/* Сузір'я мерехтливих вогників та іскор */}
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

        {/* Сяюча верхівка-зірка */}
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
      {/* М'який іній уздовж верхніх країв усередині картки */}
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

      {/* Підвісні прикраси для лівої картки балансу */}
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

      {/* Підвісні прикраси для правої картки балансу */}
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

      {/* Підвісна сніжинка під лівим нижнім кутом календаря */}
      {variant === 'calendar' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[42px] left-5 hidden sm:flex z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
            <div className="w-px h-5 bg-gradient-to-b from-cyan-200/65 to-white/30" />
            <TinySnowflakeSvg size={22} color="#bae6fd" />
          </div>
        </div>
      )}

      {/* Зірочка у верхньому правому куті форми */}
      {variant === 'form' && (
        <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-4 z-10">
          <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
            <div className="w-px h-4 bg-gradient-to-b from-cyan-100/70 to-white/35" />
            <FourPointStarSvg size={15} color="#f0f9ff" />
          </div>
        </div>
      )}

      {/* Підвісні кульки та сніжинка під нижньою карткою правої колонки */}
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
 * Снігові шапки та крижані бурульки (для карток розділу Тімлідської)
 */
export function SnowCapOverlay({ wide = false }: { wide?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const snowGradId = `snowCapGrad-${uid}`;
  const iceGradId = `icicleGrad-${uid}`;

  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 -top-[10px] z-20 flex justify-between items-start">
      {/* Ліва снігова шапка з бурульками */}
      <svg
        viewBox="0 0 190 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={wide ? 'w-[140px] sm:w-[205px] h-auto -ml-[2px]' : 'w-[125px] sm:w-[165px] h-auto -ml-[2px]'}
      >
        <defs>
          <linearGradient id={snowGradId} x1="0" y1="0" x2="0" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="68%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id={iceGradId} x1="0" y1="10" x2="0" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#7dd3fc" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Прозорі бурульки під лівим краєм */}
        <path d="M5 14 L10 14 L7.4 39 Z" fill={`url(#${iceGradId})`} />
        <path d="M13 13 L17.5 13 L15.2 29 Z" fill={`url(#${iceGradId})`} opacity="0.88" />
        <path d="M24 12 L27.5 12 L25.7 23 Z" fill={`url(#${iceGradId})`} opacity="0.72" />

        {/* Пухка снігова шапка */}
        <path
          d="M1 14 C1 8, 7 3, 18 3 C28 3, 33 0, 48 1 C66 2, 74 5, 92 4 C112 3, 128 6, 146 7 C162 8, 174 8, 182 10.5 C166 12, 144 12, 124 13 C106 14, 92 12, 78 13 C64 14, 52 16, 40 13.5 C26 11, 14 14, 5 18 C2 19, 1 17, 1 14 Z"
          fill={`url(#${snowGradId})`}
          style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))' }}
        />
        {/* Світлий блік по верху кучугури */}
        <path
          d="M10 6 C22 3.5, 42 1.8, 66 3.2 C86 4.4, 114 4.8, 148 7.5"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.9"
        />
      </svg>

      {/* Легка снігова смужка по центру для широких карток */}
      {wide && (
        <svg
          viewBox="0 0 180 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="hidden md:block w-[160px] h-auto mt-[1px]"
        >
          <path
            d="M4 10 C22 4, 48 3, 74 5 C96 6.5, 118 2.5, 142 4.5 C158 5.8, 168 8, 176 10.5 C152 11.5, 128 11, 102 12 C74 13, 38 12, 4 10 Z"
            fill="#e2e8f0"
            opacity="0.94"
            style={{ filter: 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.35))' }}
          />
          <path
            d="M22 6.5 C50 4, 90 5, 134 5"
            stroke="#ffffff"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.88"
          />
        </svg>
      )}

      {/* Права снігова шапка з бурульками */}
      <svg
        viewBox="0 0 190 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={wide ? 'w-[140px] sm:w-[205px] h-auto -mr-[2px]' : 'w-[125px] sm:w-[165px] h-auto -mr-[2px]'}
      >
        <path d="M178 13 L184 13 L181.2 40 Z" fill={`url(#${iceGradId})`} />
        <path d="M168 12 L173 12 L170.5 31 Z" fill={`url(#${iceGradId})`} opacity="0.9" />
        <path d="M156 12 L160 12 L158 24 Z" fill={`url(#${iceGradId})`} opacity="0.72" />
        <path d="M140 12 L143.2 12 L141.6 20 Z" fill={`url(#${iceGradId})`} opacity="0.58" />

        <path
          d="M189 14 C189 7.5, 182 3, 170 3 C158 3, 150 0.5, 134 1.5 C118 2.5, 108 5.5, 88 5 C68 4.5, 52 7, 36 8 C22 9, 12 9.5, 6 11 C24 12, 46 12.5, 68 13 C88 13.5, 106 11.5, 122 13.5 C136 15, 150 13, 164 14 C174 14.5, 180 17, 185 18 C188 19, 189 17, 189 14 Z"
          fill={`url(#${snowGradId})`}
          style={{ filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.45))' }}
        />
        <path
          d="M180 6 C166 3.5, 144 2.2, 120 3.8 C98 5.2, 70 5.5, 36 8"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.9"
        />
      </svg>
    </div>
  );
}