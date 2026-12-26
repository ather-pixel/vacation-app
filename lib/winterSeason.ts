'use client';

import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'winter_theme_enabled';

export function isCalendarWinter(): boolean {
  const month = new Date().getMonth();
  return month === 11 || month === 0 || month === 1;
}

export function useWinterSeason(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // ігноруємо
    }
    return isCalendarWinter();
  });

  useEffect(() => {
    const read = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === 'true') setEnabled(true);
        else if (saved === 'false') setEnabled(false);
        else setEnabled(isCalendarWinter());
      } catch {
        setEnabled(isCalendarWinter());
      }
    };

    read();
    window.addEventListener('winter-theme-change', read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener('winter-theme-change', read);
      window.removeEventListener('storage', read);
    };
  }, []);

  return enabled;
}

export function useWinterSeasonToggle() {
  const isWinter = useWinterSeason();

  const toggleWinter = useCallback(() => {
    const next = !isWinter;
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // ігноруємо
    }
    window.dispatchEvent(new Event('winter-theme-change'));
  }, [isWinter]);

  return { isWinter, toggleWinter };
}