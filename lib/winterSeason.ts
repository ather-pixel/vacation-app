'use client';

import { useEffect, useState } from 'react';

const WINTER_START_MONTH = 12;
const WINTER_START_DAY = 15;
const WINTER_END_MONTH = 1;
const WINTER_END_DAY = 31;

/**
 * Перевіряє, чи входить дата в період з 15 грудня по 31 січня включно за київським часом
 */
export function isWinterSeasonActive(date: Date = new Date()): boolean {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Kyiv',
    month: 'numeric',
    day: 'numeric',
  });

  const parts = formatter.formatToParts(date);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);

  if (!month || !day) return false;

  const isDecemberActive = month === WINTER_START_MONTH && day >= WINTER_START_DAY;
  const isJanuaryActive = month === WINTER_END_MONTH && day <= WINTER_END_DAY;

  return isDecemberActive || isJanuaryActive;
}

/**
 * Hydration-safe хук для клієнтських компонентів.
 * Підтримує параметри ?winter=1 (увімкнути примусово) та ?winter=0 (вимкнути для перевірки).
 */
export function useWinterSeason(): boolean {
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const evaluate = () => {
      const params = new URLSearchParams(window.location.search);
      const override = params.get('winter');
      if (override === '1') {
        setIsActive(true);
        return;
      }
      if (override === '0') {
        setIsActive(false);
        return;
      }
      setIsActive(isWinterSeasonActive());
    };

    evaluate();
    const timer = window.setInterval(evaluate, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  return isActive;
}