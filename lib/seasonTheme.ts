'use client';

import { useCallback, useEffect, useState } from 'react';

export type SeasonQuarter = 'q1' | 'q2' | 'q3' | 'q4';
export type SeasonPreference = SeasonQuarter | 'auto';

const STORAGE_KEY = 'season_theme_pref';

export function getQuarterByMonth(month = new Date().getMonth()): SeasonQuarter {
  if (month <= 2) return 'q1'; // січ–бер
  if (month <= 5) return 'q2'; // кві–чер
  if (month <= 8) return 'q3'; // лип–вер
  return 'q4'; // жов–гру
}

export function useSeasonTheme() {
  const [pref, setPref] = useState<SeasonPreference>('auto');
  const [autoQuarter, setAutoQuarter] = useState<SeasonQuarter>(() => getQuarterByMonth());

  useEffect(() => {
    const read = () => {
      setAutoQuarter(getQuarterByMonth());
      try {
        const saved = localStorage.getItem(STORAGE_KEY) as SeasonPreference | null;
        if (saved === 'q1' || saved === 'q2' || saved === 'q3' || saved === 'q4' || saved === 'auto') {
          setPref(saved);
        }
      } catch {
        // ігноруємо обмеження storage
      }
    };

    read();
    window.addEventListener('season-theme-change', read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener('season-theme-change', read);
      window.removeEventListener('storage', read);
    };
  }, []);

  const setSeasonPref = useCallback((next: SeasonPreference) => {
    setPref(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ігноруємо
    }
    window.dispatchEvent(new Event('season-theme-change'));
  }, []);

  const activeQuarter: SeasonQuarter = pref === 'auto' ? autoQuarter : pref;

  return {
    quarter: activeQuarter,
    preference: pref,
    setSeasonPref,
    isWinter: activeQuarter === 'q1',
  };
}

/**
 * Зворотна сумісність для AdminDashboard та VacationBooking.
 */
export function useWinterSeason(): boolean {
  const { isWinter } = useSeasonTheme();
  return isWinter;
}