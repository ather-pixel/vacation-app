'use client';

import React, { useId } from 'react';

export type SeasonKey = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonCardSeason = SeasonKey | 'q1' | 'q2' | 'q3' | 'q4';

export type FrostedVariant =
  | 'balanceLeft'
  | 'balanceRight'
  | 'calendar'
  | 'form'
  | 'myRequests'
  | 'overflowRequests'
  | 'leads'
  | 'whitelist'
  | 'employees'
  | 'requests'
  | 'auth';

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

type Corner = 'tl' | 'tr' | 'bl' | 'br';

/* ============================================================================
 *  ШЛЯХИ ДО СЕЗОННИХ АСЕТІВ (усі 20 файлів: 4 старі + 16 нових .webp)
 * ========================================================================== */

type SpringCornerAsset = 'tl' | 'tr' | '2' | '8' | '10' | '15' | '16';
type SpringStripAsset = '1' | '5' | '14';
type SummerCornerAsset = '3' | '12';
type SummerTopAsset = '6' | '9';
type AutumnTopAsset = 'patina' | '4' | '7' | '13';
type AutumnCornerAsset = 'oak' | '11';

const SPRING_CORNER_SRC: Record<SpringCornerAsset, string> = {
  tl: '/spring/moss-tl.webp',
  tr: '/spring/moss-tr.webp',
  '2': '/spring/2.webp',   // темний мох із плющем (правий верх)
  '8': '/spring/8.webp',   // яскравий мох із папороттю та білими квітами (лівий верх)
  '10': '/spring/10.webp', // темний мох із двома рожевими пелюстками (правий верх)
  '15': '/spring/15.webp', // яскравий мох із рожевими пелюстками (лівий верх)
  '16': '/spring/16.webp', // світлий мох із папороттю та плющем (правий верх)
};

const SPRING_STRIP_SRC: Record<SpringStripAsset, string> = {
  '1': '/spring/1.webp',   // темна смужка з конюшиною та білими квітами (по центру кадру)
  '5': '/spring/5.webp',   // густа конюшина з росою (лежить у верхній третині кадру)
  '14': '/spring/14.webp', // світла смужка з росою та рожевими квітами
};

const SUMMER_CORNER_SRC: Record<SummerCornerAsset, string> = {
  '3': '/summer/3.webp',   // бірюзова каустика з тінню пальми (лівий верх)
  '12': '/summer/12.webp', // золота каустика з променями та боке (правий верх)
};

const SUMMER_TOP_SRC: Record<SummerTopAsset, string> = {
  '6': '/summer/6.webp',   // верхня бірюзова каустика з бульбашками
  '9': '/summer/9.webp',   // верхній градієнт каустики: бірюза → золото
};

const AUTUMN_TOP_SRC: Record<AutumnTopAsset, string> = {
  patina: '/autumn/patina-top.webp',
  '4': '/autumn/4.webp',   // мідно-золоті іскри та пил зверху
  '7': '/autumn/7.webp',   // мереживні скелети осіннього листя та іскри зверху
  '13': '/autumn/13.webp', // мідно-іржавий обпалений край зверху
};

const AUTUMN_CORNER_SRC: Record<AutumnCornerAsset, string> = {
  oak: '/autumn/oak-leaves.webp',
  '11': '/autumn/11.webp', // гілка з жолудем і ягодами (правий верх)
};

// Фільтр, що дотискає майже чорні артефакти стиснення WebP у чистий #000 під mix-blend-screen
const DARK_WEBP_CLEAN = 'contrast(1.06) brightness(0.96)';

function combineFilters(...parts: Array<string | undefined>): string | undefined {
  const merged = parts.filter(Boolean).join(' ');
  return merged || undefined;
}

/* ============================================================================
 *  НАЛАШТУВАННЯ ВЕСНЯНОГО МОХУ (кути + горизонтальні смужки)
 *  Якщо лінія картки десь ледь виглядає — збільш MOSS_SHIFT_X / MOSS_SHIFT_Y
 *  або локальний shiftX / shiftY у конкретному елементі.
 * ========================================================================== */

const MOSS_SHIFT_X = 12; // % назовні по горизонталі для старих moss-tl / moss-tr
const MOSS_SHIFT_Y = 18; // % назовні по вертикалі для старих moss-tl / moss-tr

interface MossPatchConfig {
  asset: SpringCornerAsset;
  corner: Corner;
  widthClass: string;
  flipX?: boolean;
  flipY?: boolean;
  shiftX?: number;
  shiftY?: number;
  filter?: string;
  opacity?: number;
}

interface MossStripConfig {
  asset: SpringStripAsset;
  edge: 'top' | 'bottom';
  align?: 'center' | 'left' | 'right';
  offsetX?: string;
  /**
   * % зміщення по вертикалі від власної висоти картинки:
   * - для 1.webp (по центру кадру): top ≈ -48, bottom ≈ 48
   * - для 14.webp (трохи вище центру): top ≈ -36
   * - для 5.webp (у верхній третині, низ порожній): top ≈ -13
   */
  shiftY?: number;
  widthClass: string;
  flipX?: boolean;
  filter?: string;
  opacity?: number;
}

const SPRING_LAYOUTS: Record<
  FrostedVariant,
  {
    patches: MossPatchConfig[];
    strips?: MossStripConfig[];
    background: string;
    boxShadow: string;
  }
> = {
  balanceLeft: {
    patches: [
      {
        asset: '8',
        corner: 'tl',
        widthClass: 'w-[154px] sm:w-[180px]',
        shiftX: 8,
        shiftY: 10,
      },
    ],
    background:
      'radial-gradient(ellipse 46% 48% at 0% 0%, rgba(22, 101, 52, 0.30) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.16), inset 0 18px 28px -20px rgba(34, 197, 94, 0.22)',
  },
  balanceRight: {
    patches: [
      {
        asset: '10',
        corner: 'tr',
        widthClass: 'w-[168px] sm:w-[198px]',
        shiftX: 16,
        shiftY: 16,
      },
    ],
    background:
      'radial-gradient(ellipse 46% 48% at 100% 0%, rgba(21, 128, 61, 0.26) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.16), inset 0 18px 28px -20px rgba(74, 222, 128, 0.18)',
  },
  calendar: {
    patches: [
      { asset: 'tl', corner: 'tl', widthClass: 'w-[192px] sm:w-[232px]' },
      {
        asset: '2',
        corner: 'tr',
        widthClass: 'w-[174px] sm:w-[208px]',
        shiftX: 9,
        shiftY: 12,
        filter: 'brightness(0.95)',
      },
      {
        asset: '16',
        corner: 'bl',
        flipX: true,
        flipY: true,
        widthClass: 'w-[116px] sm:w-[136px]',
        shiftX: 9,
        shiftY: 13,
        filter: 'hue-rotate(-4deg) brightness(0.90)',
        opacity: 0.9,
      },
    ],
    strips: [
      {
        asset: '5',
        edge: 'top',
        align: 'center',
        shiftY: -13,
        widthClass: 'w-[210px] sm:w-[255px]',
        opacity: 0.94,
      },
      {
        asset: '1',
        edge: 'bottom',
        align: 'center',
        shiftY: 48,
        widthClass: 'w-[210px] sm:w-[260px]',
        opacity: 0.95,
      },
    ],
    background:
      'radial-gradient(ellipse 32% 30% at 0% 0%, rgba(22, 101, 52, 0.28) 0%, transparent 72%), radial-gradient(ellipse 30% 26% at 100% 0%, rgba(20, 83, 45, 0.24) 0%, transparent 72%), radial-gradient(ellipse 22% 22% at 0% 100%, rgba(22, 101, 52, 0.16) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.14), inset 0 18px 30px -22px rgba(34, 197, 94, 0.20)',
  },
  form: {
    // Без моху зліва зверху, щоб не злипався з правим верхнім кутом календаря
    patches: [
      {
        asset: '15',
        corner: 'tr',
        flipX: true,
        widthClass: 'w-[164px] sm:w-[192px]',
        shiftX: 8,
        shiftY: 12,
        filter: 'hue-rotate(-6deg) saturate(1.05)',
      },
      {
        asset: 'tr',
        corner: 'br',
        flipY: true,
        widthClass: 'w-[108px] sm:w-[128px]',
        shiftX: 13,
        shiftY: 20,
        filter: 'hue-rotate(6deg) brightness(0.91)',
        opacity: 0.88,
      },
    ],
    background:
      'radial-gradient(ellipse 52% 40% at 100% 0%, rgba(22, 101, 52, 0.28) 0%, transparent 72%), radial-gradient(ellipse 40% 34% at 100% 100%, rgba(20, 83, 45, 0.18) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.16), inset -12px 0 24px -20px rgba(74, 222, 128, 0.16)',
  },
  myRequests: {
    patches: [
      {
        asset: '2',
        corner: 'tl',
        flipX: true,
        widthClass: 'w-[148px] sm:w-[174px]',
        shiftX: 9,
        shiftY: 12,
        filter: 'hue-rotate(4deg) brightness(0.96)',
      },
    ],
    strips: [
      {
        asset: '1',
        edge: 'bottom',
        align: 'center',
        shiftY: 48,
        widthClass: 'w-[170px] sm:w-[205px]',
        flipX: true,
        opacity: 0.92,
      },
    ],
    background:
      'radial-gradient(ellipse 48% 42% at 0% 0%, rgba(22, 101, 52, 0.24) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.16), inset 12px 0 24px -20px rgba(74, 222, 128, 0.16)',
  },
  overflowRequests: {
    patches: [
      {
        asset: '10',
        corner: 'tl',
        flipX: true,
        widthClass: 'w-[162px] sm:w-[190px]',
        shiftX: 16,
        shiftY: 16,
        filter: 'brightness(0.95)',
      },
      {
        asset: '16',
        corner: 'tr',
        widthClass: 'w-[186px] sm:w-[222px]',
        shiftX: 8,
        shiftY: 12,
        filter: 'hue-rotate(-5deg) saturate(1.04)',
      },
    ],
    strips: [
      {
        asset: '14',
        edge: 'top',
        align: 'center',
        shiftY: -36,
        widthClass: 'w-[205px] sm:w-[250px]',
        opacity: 0.95,
      },
    ],
    background:
      'radial-gradient(ellipse 28% 36% at 0% 0%, rgba(22, 101, 52, 0.24) 0%, transparent 72%), radial-gradient(ellipse 32% 36% at 100% 0%, rgba(22, 101, 52, 0.26) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.15), inset 0 18px 28px -22px rgba(34, 197, 94, 0.20)',
  },
  /* --- Тімлідська (усі 4 картки унікальні) --- */
  leads: {
    patches: [
      {
        asset: 'tr',
        corner: 'tl',
        flipX: true,
        widthClass: 'w-[152px] sm:w-[176px]',
        filter: 'hue-rotate(5deg)',
      },
    ],
    strips: [
      {
        asset: '1',
        edge: 'bottom',
        align: 'center',
        shiftY: 48,
        widthClass: 'w-[165px] sm:w-[195px]',
        opacity: 0.92,
      },
    ],
    background:
      'radial-gradient(ellipse 46% 48% at 0% 0%, rgba(22, 101, 52, 0.28) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.16), inset 0 18px 28px -20px rgba(34, 197, 94, 0.20)',
  },
  whitelist: {
    patches: [
      {
        asset: '8',
        corner: 'tr',
        flipX: true,
        widthClass: 'w-[158px] sm:w-[186px]',
        shiftX: 8,
        shiftY: 10,
        filter: 'hue-rotate(-4deg) brightness(0.95)',
      },
      {
        asset: '2',
        corner: 'bl',
        flipX: true,
        flipY: true,
        widthClass: 'w-[108px] sm:w-[128px]',
        shiftX: 9,
        shiftY: 13,
        opacity: 0.88,
        filter: 'hue-rotate(6deg) brightness(0.90)',
      },
    ],
    background:
      'radial-gradient(ellipse 46% 44% at 100% 0%, rgba(21, 128, 61, 0.26) 0%, transparent 72%), radial-gradient(ellipse 30% 34% at 0% 100%, rgba(20, 83, 45, 0.16) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.16), inset -12px 0 24px -20px rgba(74, 222, 128, 0.16)',
  },
  employees: {
    patches: [
      {
        asset: '15',
        corner: 'tl',
        widthClass: 'w-[178px] sm:w-[214px]',
        shiftX: 8,
        shiftY: 12,
        filter: 'brightness(0.95)',
      },
      {
        asset: '10',
        corner: 'tr',
        widthClass: 'w-[168px] sm:w-[200px]',
        shiftX: 16,
        shiftY: 16,
        filter: 'hue-rotate(6deg) saturate(0.94)',
      },
      {
        asset: 'tl',
        corner: 'br',
        flipX: true,
        flipY: true,
        widthClass: 'w-[102px] sm:w-[120px]',
        shiftX: 13,
        shiftY: 20,
        opacity: 0.84,
        filter: 'hue-rotate(-5deg) brightness(0.89)',
      },
    ],
    strips: [
      {
        asset: '5',
        edge: 'top',
        align: 'center',
        shiftY: -13,
        widthClass: 'w-[225px] sm:w-[280px]',
        flipX: true,
        opacity: 0.94,
      },
    ],
    background:
      'radial-gradient(ellipse 30% 34% at 0% 0%, rgba(22, 101, 52, 0.28) 0%, transparent 72%), radial-gradient(ellipse 26% 30% at 100% 0%, rgba(20, 83, 45, 0.22) 0%, transparent 72%), radial-gradient(ellipse 22% 24% at 100% 100%, rgba(22, 101, 52, 0.15) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.14), inset 0 18px 28px -22px rgba(34, 197, 94, 0.18)',
  },
  requests: {
    patches: [
      {
        asset: '16',
        corner: 'tl',
        flipX: true,
        widthClass: 'w-[174px] sm:w-[208px]',
        shiftX: 8,
        shiftY: 12,
        filter: 'hue-rotate(-5deg)',
      },
      {
        asset: '2',
        corner: 'br',
        flipY: true,
        widthClass: 'w-[116px] sm:w-[138px]',
        shiftX: 9,
        shiftY: 13,
        opacity: 0.88,
        filter: 'brightness(0.92)',
      },
    ],
    strips: [
      {
        asset: '14',
        edge: 'top',
        align: 'center',
        shiftY: -36,
        widthClass: 'w-[205px] sm:w-[255px]',
        flipX: true,
        opacity: 0.95,
      },
    ],
    background:
      'radial-gradient(ellipse 32% 36% at 0% 0%, rgba(22, 101, 52, 0.26) 0%, transparent 72%), radial-gradient(ellipse 26% 28% at 100% 100%, rgba(20, 83, 45, 0.18) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.15), inset 0 18px 28px -22px rgba(34, 197, 94, 0.18)',
  },
  auth: {
    patches: [
      {
        asset: '8',
        corner: 'tl',
        widthClass: 'w-[168px] sm:w-[198px]',
        shiftX: 8,
        shiftY: 10,
      },
      {
        asset: '10',
        corner: 'tr',
        widthClass: 'w-[170px] sm:w-[202px]',
        shiftX: 16,
        shiftY: 16,
      },
    ],
    strips: [
      {
        asset: '1',
        edge: 'bottom',
        align: 'center',
        shiftY: 48,
        widthClass: 'w-[200px] sm:w-[240px]',
        opacity: 0.94,
      },
    ],
    background:
      'radial-gradient(ellipse 40% 34% at 0% 0%, rgba(22, 101, 52, 0.28) 0%, transparent 72%), radial-gradient(ellipse 36% 32% at 100% 0%, rgba(22, 101, 52, 0.24) 0%, transparent 72%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(134, 239, 172, 0.18), inset 0 18px 30px -20px rgba(34, 197, 94, 0.22)',
  },
};

function getCornerAnchorClass(corner: Corner): string {
  if (corner === 'tl') return 'top-0 left-0';
  if (corner === 'tr') return 'top-0 right-0';
  if (corner === 'bl') return 'bottom-0 left-0';
  return 'bottom-0 right-0';
}

function getOutwardTranslate(corner: Corner, sx: number, sy: number): string {
  const x = corner === 'tl' || corner === 'bl' ? -sx : sx;
  const y = corner === 'tl' || corner === 'tr' ? -sy : sy;
  return `translate(${x}%, ${y}%)`;
}

function getMaskPoint(corner: Corner): string {
  if (corner === 'tl') return '10% 10%';
  if (corner === 'tr') return '90% 10%';
  if (corner === 'bl') return '10% 90%';
  return '90% 90%';
}

function getStripStyle(strip: MossStripConfig): React.CSSProperties {
  const align = strip.align ?? 'center';
  const shiftY = strip.shiftY ?? (strip.edge === 'top' ? -45 : 48);
  const style: React.CSSProperties = { margin: 0 };

  if (align === 'center') {
    style.left = '50%';
    style.transform = `translate(-50%, ${shiftY}%)`;
  } else if (align === 'left') {
    style.left = strip.offsetX ?? '10%';
    style.transform = `translateY(${shiftY}%)`;
  } else {
    style.right = strip.offsetX ?? '10%';
    style.transform = `translateY(${shiftY}%)`;
  }

  return style;
}

/* ============================================================================
 *  НАЛАШТУВАННЯ ЛІТНІХ КАУСТИКІВ (/summer/3, 6, 9, 12.webp)
 * ========================================================================== */

interface CausticPatchConfig {
  asset: SummerCornerAsset; // '3' = бірюза з пальмою (TL), '12' = золото з променями (TR)
  corner: Corner;
  widthClass: string;
  flipX?: boolean;
  flipY?: boolean;
  opacity?: number;
  filter?: string;
}

interface SummerTopConfig {
  asset: SummerTopAsset; // '6' = бірюзова смуга, '9' = бірюза → золото
  heightClass: string;
  objectPosition: string;
  flipX?: boolean;
  opacity: number;
  filter?: string;
}

const SUMMER_LAYOUTS: Record<
  FrostedVariant,
  {
    top?: SummerTopConfig;
    caustics?: CausticPatchConfig[];
    bar: string;
    boxShadow: string;
  }
> = {
  balanceLeft: {
    caustics: [
      { asset: '3', corner: 'tl', widthClass: 'w-[180px] sm:w-[220px]', opacity: 0.9 },
      { asset: '12', corner: 'br', flipY: true, widthClass: 'w-[180px] sm:w-[225px]', opacity: 0.38 },
    ],
    bar: 'linear-gradient(90deg, rgba(103,232,249,0.78) 0%, rgba(165,243,252,0.18) 65%, transparent 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(165, 243, 252, 0.40), inset 0 20px 30px -20px rgba(34, 211, 238, 0.24)',
  },
  balanceRight: {
    caustics: [
      {
        asset: '12',
        corner: 'tr',
        widthClass: 'w-[235px] sm:w-[295px]',
        opacity: 0.92,
        filter: 'hue-rotate(-6deg) saturate(1.1)',
      },
    ],
    bar: 'linear-gradient(90deg, transparent 0%, rgba(253,230,138,0.22) 38%, rgba(251,191,36,0.78) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(253, 230, 138, 0.36), inset -18px 0 30px -20px rgba(251, 191, 36, 0.24)',
  },
  calendar: {
    top: {
      asset: '9',
      heightClass: 'h-[118px] sm:h-[138px]',
      objectPosition: 'center top',
      opacity: 0.9,
    },
    caustics: [
      {
        asset: '3',
        corner: 'br',
        flipX: true,
        flipY: true,
        widthClass: 'w-[165px] sm:w-[210px]',
        opacity: 0.26,
        filter: 'hue-rotate(12deg)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(103,232,249,0.78) 0%, rgba(165,243,252,0.22) 38%, rgba(253,230,138,0.26) 64%, rgba(251,191,36,0.72) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(165, 243, 252, 0.44), inset 0 20px 30px -20px rgba(34, 211, 238, 0.22), inset -18px 0 28px -22px rgba(251, 191, 36, 0.22)',
  },
  form: {
    // Холодний аква-контраст поруч із золотим правим краєм календаря
    top: {
      asset: '6',
      heightClass: 'h-[82px] sm:h-[96px]',
      objectPosition: 'right top',
      opacity: 0.85,
    },
    caustics: [
      {
        asset: '3',
        corner: 'br',
        flipX: true,
        flipY: true,
        widthClass: 'w-[155px] sm:w-[190px]',
        opacity: 0.44,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(103,232,249,0.22) 0%, rgba(56,189,248,0.68) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(165, 243, 252, 0.34), inset 0 20px 28px -20px rgba(34, 211, 238, 0.20), inset 0 -16px 26px -20px rgba(34, 211, 238, 0.18)',
  },
  myRequests: {
    top: {
      asset: '6',
      heightClass: 'h-[78px] sm:h-[92px]',
      objectPosition: 'left top',
      flipX: true,
      opacity: 0.86,
      filter: 'hue-rotate(10deg)',
    },
    bar: 'linear-gradient(90deg, rgba(253,230,138,0.14) 0%, rgba(56,189,248,0.68) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(125, 211, 252, 0.36), inset -16px 0 28px -22px rgba(14, 165, 233, 0.24)',
  },
  overflowRequests: {
    caustics: [
      {
        asset: '12',
        corner: 'tl',
        flipX: true,
        widthClass: 'w-[265px] sm:w-[340px]',
        opacity: 0.72,
        filter: 'saturate(0.88)',
      },
      {
        asset: '3',
        corner: 'tr',
        flipX: true,
        widthClass: 'w-[225px] sm:w-[280px]',
        opacity: 0.78,
        filter: 'hue-rotate(-10deg)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(251,191,36,0.58) 0%, rgba(165,243,252,0.22) 50%, rgba(45,212,191,0.72) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(153, 246, 228, 0.36), inset 0 18px 28px -22px rgba(45, 212, 191, 0.22)',
  },
  /* --- Тімлідська (усі 4 картки унікальні) --- */
  leads: {
    top: {
      asset: '6',
      heightClass: 'h-[82px] sm:h-[94px]',
      objectPosition: 'center top',
      opacity: 0.9,
      filter: 'hue-rotate(-10deg)',
    },
    bar: 'linear-gradient(90deg, rgba(45,212,191,0.82) 0%, rgba(103,232,249,0.20) 60%, transparent 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(153, 246, 228, 0.40), inset 16px 0 28px -20px rgba(45, 212, 191, 0.24)',
  },
  whitelist: {
    caustics: [
      {
        asset: '12',
        corner: 'tr',
        widthClass: 'w-[235px] sm:w-[295px]',
        opacity: 0.88,
        filter: 'hue-rotate(-10deg) saturate(1.16)',
      },
      {
        asset: '3',
        corner: 'bl',
        flipY: true,
        widthClass: 'w-[130px] sm:w-[160px]',
        opacity: 0.38,
      },
    ],
    bar: 'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.24) 45%, rgba(245,158,11,0.78) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(253, 230, 138, 0.38), inset -16px 0 28px -20px rgba(245, 158, 11, 0.24)',
  },
  employees: {
    top: {
      asset: '9',
      heightClass: 'h-[116px] sm:h-[134px]',
      objectPosition: 'center top',
      flipX: true,
      opacity: 0.86,
      filter: 'saturate(0.92)',
    },
    caustics: [
      {
        asset: '3',
        corner: 'bl',
        flipY: true,
        widthClass: 'w-[140px] sm:w-[175px]',
        opacity: 0.24,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(253,230,138,0.60) 0%, rgba(165,243,252,0.24) 48%, rgba(103,232,249,0.75) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(165, 243, 252, 0.40), inset 0 18px 28px -20px rgba(34, 211, 238, 0.22)',
  },
  requests: {
    top: {
      asset: '6',
      heightClass: 'h-[98px] sm:h-[114px]',
      objectPosition: 'right top',
      opacity: 0.78,
      filter: 'hue-rotate(14deg)',
    },
    caustics: [
      {
        asset: '12',
        corner: 'tl',
        flipX: true,
        widthClass: 'w-[265px] sm:w-[335px]',
        opacity: 0.82,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(251,191,36,0.74) 0%, rgba(253,230,138,0.20) 40%, rgba(56,189,248,0.72) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(253, 230, 138, 0.34), inset 0 18px 28px -20px rgba(56, 189, 248, 0.22)',
  },
  auth: {
    top: {
      asset: '9',
      heightClass: 'h-[98px] sm:h-[114px]',
      objectPosition: 'center top',
      opacity: 0.94,
    },
    bar: 'linear-gradient(90deg, rgba(103,232,249,0.78) 0%, rgba(165,243,252,0.22) 42%, rgba(253,230,138,0.28) 62%, rgba(251,191,36,0.76) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(165, 243, 252, 0.45), inset 0 20px 30px -20px rgba(34, 211, 238, 0.24), inset -18px 0 28px -22px rgba(251, 191, 36, 0.24)',
  },
};

/* ============================================================================
 *  НАЛАШТУВАННЯ ОСІННЬОЇ ПАТИНИ, ІСКОР, СКЕЛЕТІВ ЛИСТЯ ТА ЖОЛУДЯ
 * ========================================================================== */

interface LeafPatchConfig {
  asset: AutumnCornerAsset;
  corner: Corner;
  widthClass: string;
  offsetClass: string;
  rotateDeg: number;
  flipX?: boolean;
  filter?: string;
  opacity?: number;
}

interface AutumnLayoutConfig {
  top: {
    asset: AutumnTopAsset;
    heightClass: string;
    objectPosition: string;
    flipX?: boolean;
    opacity: number;
    filter?: string;
  };
  leaves: LeafPatchConfig[];
  bar: string;
  boxShadow: string;
}

const AUTUMN_LAYOUTS: Record<FrostedVariant, AutumnLayoutConfig> = {
  balanceLeft: {
    top: {
      asset: '4',
      heightClass: 'h-[82px]',
      objectPosition: 'left top',
      opacity: 0.92,
    },
    leaves: [
      {
        asset: 'oak',
        corner: 'tl',
        widthClass: 'w-[58px] sm:w-[66px]',
        offsetClass: '-top-[15px] -left-[12px]',
        rotateDeg: -18,
        flipX: true,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(234,88,12,0.70) 0%, rgba(251,191,36,0.45) 55%, rgba(180,83,9,0.28) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.34), inset 0 22px 30px -18px rgba(180, 83, 9, 0.30)',
  },
  balanceRight: {
    top: {
      asset: 'patina',
      heightClass: 'h-[68px]',
      objectPosition: 'right top',
      flipX: true,
      opacity: 0.78,
      filter: 'hue-rotate(10deg) brightness(0.90)',
    },
    leaves: [
      {
        asset: '11',
        corner: 'tr',
        widthClass: 'w-[118px] sm:w-[136px]',
        offsetClass: '-top-[12px] -right-[10px]',
        rotateDeg: 2,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(180,83,9,0.28) 0%, rgba(217,119,6,0.52) 48%, rgba(251,191,36,0.68) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.30), inset 0 22px 30px -18px rgba(146, 64, 14, 0.30)',
  },
  calendar: {
    top: {
      asset: '7',
      heightClass: 'h-[116px] sm:h-[136px]',
      objectPosition: 'center top',
      opacity: 0.94,
    },
    leaves: [
      {
        asset: '11',
        corner: 'tr',
        widthClass: 'w-[144px] sm:w-[168px]',
        offsetClass: '-top-[14px] -right-[10px]',
        rotateDeg: 0,
        filter: 'brightness(0.96)',
      },
      {
        asset: 'oak',
        corner: 'bl',
        widthClass: 'w-[60px] sm:w-[70px]',
        offsetClass: '-bottom-[16px] -left-[14px]',
        rotateDeg: 138,
        filter: 'hue-rotate(-12deg) brightness(0.84) saturate(1.1)',
        opacity: 0.92,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(194,65,12,0.55) 0%, rgba(251,191,36,0.72) 38%, rgba(217,119,6,0.58) 72%, rgba(180,83,9,0.52) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.36), inset 0 22px 30px -18px rgba(180, 83, 9, 0.32), inset 14px 0 24px -22px rgba(217, 119, 6, 0.22), inset -14px 0 24px -22px rgba(217, 119, 6, 0.22)',
  },
  form: {
    // Без листя зверху, щоб не дублювало сусідній верхній правий кут календаря
    top: {
      asset: '4',
      heightClass: 'h-[88px]',
      objectPosition: 'right top',
      flipX: true,
      opacity: 0.85,
      filter: 'hue-rotate(8deg) brightness(0.95)',
    },
    leaves: [
      {
        asset: 'oak',
        corner: 'br',
        widthClass: 'w-[66px] sm:w-[76px]',
        offsetClass: '-bottom-[16px] -right-[12px]',
        rotateDeg: 62,
        filter: 'hue-rotate(8deg) brightness(1.04)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(217,119,6,0.34) 0%, rgba(251,191,36,0.62) 60%, rgba(180,83,9,0.50) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.30), inset 0 20px 28px -18px rgba(180, 83, 9, 0.26)',
  },
  myRequests: {
    top: {
      asset: '7',
      heightClass: 'h-[88px]',
      objectPosition: 'left top',
      flipX: true,
      opacity: 0.86,
      filter: 'hue-rotate(-6deg)',
    },
    leaves: [
      {
        asset: 'oak',
        corner: 'tr',
        widthClass: 'w-[56px] sm:w-[64px]',
        offsetClass: '-top-[14px] -right-[12px]',
        rotateDeg: 34,
        filter: 'hue-rotate(-8deg) brightness(0.94)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(180,83,9,0.42) 0%, rgba(234,88,12,0.62) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.28), inset 0 20px 26px -18px rgba(154, 52, 18, 0.28)',
  },
  overflowRequests: {
    top: {
      asset: '13',
      heightClass: 'h-[96px] sm:h-[110px]',
      objectPosition: 'center top',
      opacity: 0.9,
      filter: 'saturate(1.06)',
    },
    leaves: [
      {
        asset: '11',
        corner: 'tl',
        widthClass: 'w-[132px] sm:w-[154px]',
        offsetClass: '-top-[12px] -left-[10px]',
        rotateDeg: -2,
        flipX: true,
        filter: 'brightness(0.92) saturate(1.05)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(194,65,12,0.66) 0%, rgba(217,119,6,0.48) 52%, rgba(180,83,9,0.34) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.30), inset 0 20px 28px -18px rgba(180, 83, 9, 0.28)',
  },
  /* --- Тімлідська (усі 4 картки унікальні) --- */
  leads: {
    top: {
      asset: '13',
      heightClass: 'h-[80px]',
      objectPosition: 'left top',
      flipX: true,
      opacity: 0.85,
      filter: 'hue-rotate(-8deg)',
    },
    leaves: [
      {
        asset: 'oak',
        corner: 'tr',
        widthClass: 'w-[60px] sm:w-[68px]',
        offsetClass: '-top-[15px] -right-[11px]',
        rotateDeg: 42,
        filter: 'hue-rotate(-10deg) brightness(0.92)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(234,88,12,0.64) 0%, rgba(251,191,36,0.52) 60%, rgba(180,83,9,0.36) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.32), inset 0 20px 28px -18px rgba(154, 52, 18, 0.30)',
  },
  whitelist: {
    top: {
      asset: 'patina',
      heightClass: 'h-[66px]',
      objectPosition: 'right top',
      flipX: true,
      opacity: 0.74,
      filter: 'hue-rotate(10deg)',
    },
    leaves: [
      {
        asset: '11',
        corner: 'tl',
        widthClass: 'w-[118px] sm:w-[134px]',
        offsetClass: '-top-[12px] -left-[9px]',
        rotateDeg: 0,
        flipX: true,
        filter: 'brightness(1.04)',
      },
    ],
    bar: 'linear-gradient(90deg, rgba(251,191,36,0.64) 0%, rgba(217,119,6,0.44) 55%, rgba(180,83,9,0.34) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.30), inset 0 20px 28px -18px rgba(180, 83, 9, 0.28)',
  },
  employees: {
    top: {
      asset: '7',
      heightClass: 'h-[112px] sm:h-[130px]',
      objectPosition: 'center top',
      flipX: true,
      opacity: 0.92,
      filter: 'brightness(0.95)',
    },
    leaves: [
      {
        asset: '11',
        corner: 'tr',
        widthClass: 'w-[140px] sm:w-[164px]',
        offsetClass: '-top-[14px] -right-[10px]',
        rotateDeg: -2,
        filter: 'brightness(0.96)',
      },
      {
        asset: 'oak',
        corner: 'br',
        widthClass: 'w-[56px] sm:w-[66px]',
        offsetClass: '-bottom-[15px] -right-[12px]',
        rotateDeg: 148,
        flipX: true,
        filter: 'hue-rotate(-10deg) brightness(0.84)',
        opacity: 0.9,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(194,65,12,0.52) 0%, rgba(251,191,36,0.68) 45%, rgba(180,83,9,0.50) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.34), inset 0 22px 30px -18px rgba(180, 83, 9, 0.30)',
  },
  requests: {
    top: {
      asset: '13',
      heightClass: 'h-[92px] sm:h-[106px]',
      objectPosition: 'right top',
      flipX: true,
      opacity: 0.86,
      filter: 'hue-rotate(-5deg) brightness(0.94)',
    },
    leaves: [
      {
        asset: '11',
        corner: 'tl',
        widthClass: 'w-[134px] sm:w-[156px]',
        offsetClass: '-top-[12px] -left-[10px]',
        rotateDeg: -1,
        flipX: true,
        filter: 'hue-rotate(-6deg) brightness(0.92) saturate(1.06)',
      },
      {
        asset: 'oak',
        corner: 'br',
        widthClass: 'w-[56px] sm:w-[64px]',
        offsetClass: '-bottom-[14px] -right-[12px]',
        rotateDeg: 76,
        filter: 'hue-rotate(8deg) brightness(1.02)',
        opacity: 0.92,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(180,83,9,0.62) 0%, rgba(217,119,6,0.52) 55%, rgba(251,191,36,0.60) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.30), inset 0 20px 28px -18px rgba(154, 52, 18, 0.28)',
  },
  auth: {
    top: {
      asset: '4',
      heightClass: 'h-[92px] sm:h-[104px]',
      objectPosition: 'center top',
      opacity: 0.92,
    },
    leaves: [
      {
        asset: '11',
        corner: 'tr',
        widthClass: 'w-[134px] sm:w-[154px]',
        offsetClass: '-top-[13px] -right-[10px]',
        rotateDeg: 0,
      },
    ],
    bar: 'linear-gradient(90deg, rgba(194,65,12,0.55) 0%, rgba(251,191,36,0.72) 38%, rgba(217,119,6,0.58) 72%, rgba(180,83,9,0.52) 100%)',
    boxShadow:
      'inset 0 1px 0 0 rgba(251, 191, 36, 0.36), inset 0 22px 30px -18px rgba(180, 83, 9, 0.32)',
  },
};

/* ============================================================================
 *  ЗИМОВИЙ ІНІЙ ТА ПІДВІСНІ ПРИКРАСИ (1-в-1 зі старого WinterTheme.tsx)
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

/* ============================================================================
 *  СЕЗОННІ ОВЕРЛЕЇ КАРТОК
 * ========================================================================== */

export function SeasonCardOverlay({
  season,
  variant,
  hangBottom = false,
}: SeasonCardOverlayProps) {
  const resolved = normalizeSeason(season);
  const isWide =
    variant === 'calendar' ||
    variant === 'overflowRequests' ||
    variant === 'employees' ||
    variant === 'requests';
  const radiusClass = variant === 'auth' ? 'rounded-3xl' : 'rounded-2xl';

  /* ------------------------------------------------------------------
   * ЗИМА (winter / q1) — 1-в-1 зі старого WinterTheme.tsx
   * ------------------------------------------------------------------ */
  if (resolved === 'winter') {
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
          <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3 z-10" style={{ margin: 0 }}>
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
          <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-5 flex items-start gap-3.5 z-10" style={{ margin: 0 }}>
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
          <div aria-hidden="true" className="pointer-events-none select-none hidden sm:flex items-start gap-3.5 absolute top-0 right-6 z-10" style={{ margin: 0 }}>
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
          <div aria-hidden="true" className="pointer-events-none select-none hidden md:flex items-start gap-5 absolute top-0 left-[44%] -translate-x-1/2 z-10" style={{ margin: 0 }}>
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
          <>
            <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 left-7 flex items-start gap-2.5 z-10" style={{ margin: 0 }}>
              <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.4s' }}>
                <StringMountPin />
                <div className="w-px h-2 bg-gradient-to-b from-cyan-100/90 to-white/45" />
                <NorthStarOrnament size={14} />
              </div>
            </div>
            <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-7 flex items-start gap-2.5 z-10" style={{ margin: 0 }}>
              <div className="winter-ornament-sway-alt flex flex-col items-center" style={{ animationDelay: '-1.6s' }}>
                <StringMountPin />
                <div className="w-px h-2.5 bg-gradient-to-b from-cyan-100/90 to-cyan-200/45" />
                <SnowflakeCrystalA size={15} />
              </div>
            </div>
            <div aria-hidden="true" className="pointer-events-none select-none flex items-start justify-between w-full px-7 absolute top-full left-0 z-10" style={{ margin: 0 }}>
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

        {variant === 'calendar' && (
          <div aria-hidden="true" className="pointer-events-none select-none absolute -bottom-[44px] left-6 hidden sm:flex z-10" style={{ margin: 0 }}>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-1.2s' }}>
              <StringMountPin />
              <div className="w-px h-4 bg-gradient-to-b from-cyan-200/85 to-white/45" />
              <VintageIcicleOrnament size={15} />
            </div>
          </div>
        )}

        {variant === 'form' && (
          <div aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-4 z-10" style={{ margin: 0 }}>
            <div className="winter-ornament-sway flex flex-col items-center" style={{ animationDelay: '-0.6s' }}>
              <StringMountPin />
              <div className="w-px h-4 bg-gradient-to-b from-cyan-100/85 to-white/45" />
              <NorthStarOrnament size={16} />
            </div>
          </div>
        )}

        {hangBottom && (
          <div aria-hidden="true" className="pointer-events-none select-none hidden xl:flex items-start justify-between w-full px-6 absolute top-full left-0 z-10" style={{ margin: 0 }}>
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

  /* ------------------------------------------------------------------
   * ВЕСНА (spring / q2) — moss-tl / moss-tr + 1, 2, 5, 8, 10, 14, 15, 16
   * ------------------------------------------------------------------ */
  if (resolved === 'spring') {
    const layout = SPRING_LAYOUTS[variant];

    return (
      <>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
          style={{
            margin: 0,
            boxShadow: layout.boxShadow,
            background: layout.background,
          }}
        />

        {layout.patches.map((patch, idx) => {
          const sx = patch.shiftX ?? MOSS_SHIFT_X;
          const sy = patch.shiftY ?? MOSS_SHIFT_Y;
          const scaleX = patch.flipX ? -1 : 1;
          const scaleY = patch.flipY ? -1 : 1;
          const imgTransform =
            scaleX !== 1 || scaleY !== 1 ? `scale(${scaleX}, ${scaleY})` : undefined;

          return (
            <div
              key={`${variant}-moss-${idx}`}
              aria-hidden="true"
              className={`pointer-events-none select-none absolute ${getCornerAnchorClass(patch.corner)} ${patch.widthClass} z-20`}
              style={{
                margin: 0,
                transform: getOutwardTranslate(patch.corner, sx, sy),
              }}
            >
              <img
                src={SPRING_CORNER_SRC[patch.asset]}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                className="w-full h-auto block"
                style={{
                  transform: imgTransform,
                  opacity: patch.opacity ?? 1,
                  filter: `drop-shadow(0 4px 10px rgba(0,0,0,0.48))${patch.filter ? ` ${patch.filter}` : ''}`,
                }}
              />
            </div>
          );
        })}

        {layout.strips?.map((strip, idx) => (
          <div
            key={`${variant}-strip-${idx}`}
            aria-hidden="true"
            className={`pointer-events-none select-none absolute ${strip.edge === 'top' ? 'top-0' : 'bottom-0'} ${strip.widthClass} z-20`}
            style={getStripStyle(strip)}
          >
            <img
              src={SPRING_STRIP_SRC[strip.asset]}
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              className="w-full h-auto block"
              style={{
                transform: strip.flipX ? 'scaleX(-1)' : undefined,
                opacity: strip.opacity ?? 1,
                filter: `drop-shadow(0 4px 10px rgba(0,0,0,0.46))${strip.filter ? ` ${strip.filter}` : ''}`,
              }}
            />
          </div>
        ))}
      </>
    );
  }

  /* ------------------------------------------------------------------
   * ЛІТО (summer / q3) — /summer/3, 6, 9, 12.webp
   * ------------------------------------------------------------------ */
  if (resolved === 'summer') {
    const layout = SUMMER_LAYOUTS[variant];

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{
          margin: 0,
          boxShadow: layout.boxShadow,
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-[1.5px] z-10"
          style={{ background: layout.bar }}
        />

        {layout.top && (
          <img
            src={SUMMER_TOP_SRC[layout.top.asset]}
            alt=""
            loading="eager"
            decoding="async"
            draggable={false}
            className={`pointer-events-none select-none absolute inset-x-0 top-0 w-full ${layout.top.heightClass} object-cover mix-blend-screen`}
            style={{
              margin: 0,
              objectPosition: layout.top.objectPosition,
              opacity: layout.top.opacity,
              transform: layout.top.flipX ? 'scaleX(-1)' : undefined,
              filter: combineFilters(DARK_WEBP_CLEAN, layout.top.filter),
              maskImage:
                'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0) 100%)',
            }}
          />
        )}

        {layout.caustics?.map((c, idx) => {
          const scaleX = c.flipX ? -1 : 1;
          const scaleY = c.flipY ? -1 : 1;
          const imgTransform =
            scaleX !== 1 || scaleY !== 1 ? `scale(${scaleX}, ${scaleY})` : undefined;
          const pt = getMaskPoint(c.corner);

          return (
            <div
              key={`${variant}-caustic-${idx}`}
              className={`pointer-events-none select-none absolute ${getCornerAnchorClass(c.corner)} ${c.widthClass} mix-blend-screen`}
              style={{
                margin: 0,
                opacity: c.opacity ?? 0.9,
                maskImage: `radial-gradient(ellipse 92% 90% at ${pt}, black 40%, transparent 96%)`,
                WebkitMaskImage: `radial-gradient(ellipse 92% 90% at ${pt}, black 40%, transparent 96%)`,
              }}
            >
              <img
                src={SUMMER_CORNER_SRC[c.asset]}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                className="w-full h-auto block"
                style={{
                  transform: imgTransform,
                  filter: combineFilters(DARK_WEBP_CLEAN, c.filter),
                }}
              />
            </div>
          );
        })}
      </div>
    );
  }

  /* ------------------------------------------------------------------
   * ОСІНЬ (autumn / q4) — patina-top / 4 / 7 / 13 + oak-leaves / 11
   * ------------------------------------------------------------------ */
  const autumn = AUTUMN_LAYOUTS[variant];
  const isNewTopOverlay = autumn.top.asset !== 'patina';

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${radiusClass} overflow-hidden z-0`}
        style={{
          margin: 0,
          boxShadow: autumn.boxShadow,
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-[1.5px] z-10"
          style={{ background: autumn.bar }}
        />
        <img
          src={AUTUMN_TOP_SRC[autumn.top.asset]}
          alt=""
          loading="eager"
          decoding="async"
          draggable={false}
          className={`pointer-events-none select-none absolute inset-x-0 top-0 w-full ${autumn.top.heightClass} object-cover mix-blend-screen`}
          style={{
            margin: 0,
            objectPosition: autumn.top.objectPosition,
            opacity: autumn.top.opacity,
            transform: autumn.top.flipX ? 'scaleX(-1)' : undefined,
            filter: isNewTopOverlay
              ? combineFilters(DARK_WEBP_CLEAN, autumn.top.filter)
              : autumn.top.filter,
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 58%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 58%, rgba(0,0,0,0) 100%)',
          }}
        />
      </div>

      {autumn.leaves.map((leaf, idx) => (
        <img
          key={`${variant}-leaf-${idx}`}
          src={AUTUMN_CORNER_SRC[leaf.asset]}
          alt=""
          loading="eager"
          decoding="async"
          draggable={false}
          aria-hidden="true"
          className={`pointer-events-none select-none absolute ${leaf.offsetClass} ${leaf.widthClass} h-auto z-20`}
          style={{
            margin: 0,
            opacity: leaf.opacity ?? 1,
            transform: `${leaf.flipX ? 'scaleX(-1) ' : ''}rotate(${leaf.rotateDeg}deg)`,
            filter: `drop-shadow(0 6px 14px rgba(0,0,0,0.55))${leaf.filter ? ` ${leaf.filter}` : ''}`,
          }}
        />
      ))}
    </>
  );
}