'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

export type SeasonQuarter = 'q1' | 'q2' | 'q3' | 'q4';
export type SeasonPreference = SeasonQuarter | 'auto' | 'off';

const STORAGE_KEY = 'season_theme_pref';
const EVENT_NAME = 'season-theme-change';

const SeasonAccessContext = createContext<boolean>(false);

export function SeasonAccessProvider({
  canChooseSeason,
  children,
}: {
  canChooseSeason: boolean;
  children: React.ReactNode;
}) {
  return React.createElement(
    SeasonAccessContext.Provider,
    { value: canChooseSeason },
    children
  );
}

/**
 * Календарна пора року за місяцем (0 = січень ... 11 = грудень):
 * - Грудень (11), січень (0), лютий (1) → q1 (зима)
 * - Березень (2), квітень (3), травень (4) → q2 (весна)
 * - Червень (5), липень (6), серпень (7) → q3 (літо)
 * - Вересень (8), жовтень (9), листопад (10) → q4 (осінь)
 */
export function getSeasonByMonth(month = new Date().getMonth()): SeasonQuarter {
  if (month === 11 || month <= 1) return 'q1';
  if (month >= 2 && month <= 4) return 'q2';
  if (month >= 5 && month <= 7) return 'q3';
  return 'q4';
}

export const getQuarterByMonth = getSeasonByMonth;

const VALID_PREFS = new Set<string>(['auto', 'off', 'q1', 'q2', 'q3', 'q4']);

function readSavedPref(): SeasonPreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_PREFS.has(saved)) {
      return saved as SeasonPreference;
    }
  } catch {
    // ігноруємо обмеження storage
  }
  return 'auto';
}

/**
 * @param allowManualSelection — true лише для авторизованих тімлідів.
 * Для звичайних колег і екрану входу доступний тільки поточний календарний сезон ('auto') або вимкнення ('off').
 */
export function useSeasonTheme(allowManualSelection = false) {
  const [pref, setPref] = useState<SeasonPreference>('auto');
  const [autoSeason, setAutoSeason] = useState<SeasonQuarter>(() => getSeasonByMonth());

  useEffect(() => {
    const read = () => {
      setAutoSeason(getSeasonByMonth());
      setPref(readSavedPref());
    };

    read();
    window.addEventListener(EVENT_NAME, read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener(EVENT_NAME, read);
      window.removeEventListener('storage', read);
    };
  }, []);

  const setSeasonPref = useCallback(
    (next: SeasonPreference) => {
      const normalized: SeasonPreference =
        allowManualSelection || next === 'auto' || next === 'off' ? next : 'auto';
      setPref(normalized);
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch {
        // ігноруємо
      }
      window.dispatchEvent(new Event(EVENT_NAME));
    },
    [allowManualSelection]
  );

  const toggleSeasonEnabled = useCallback(() => {
    setSeasonPref(pref === 'off' ? 'auto' : 'off');
  }, [pref, setSeasonPref]);

  const activeSeason: SeasonQuarter | null =
    pref === 'off'
      ? null
      : allowManualSelection
      ? pref === 'auto'
        ? autoSeason
        : pref
      : autoSeason;

  return {
    season: activeSeason,
    quarter: activeSeason,
    autoSeason,
    preference: allowManualSelection ? pref : pref === 'off' ? 'off' : 'auto',
    setSeasonPref,
    toggleSeasonEnabled,
    isEnabled: activeSeason !== null,
    isWinter: activeSeason === 'q1',
  };
}

/**
 * Поточний активний сезон (або null, якщо тему вимкнено) з урахуванням SeasonAccessContext.
 */
export function useActiveSeason(): SeasonQuarter | null {
  const canChooseSeason = useContext(SeasonAccessContext);
  const { season } = useSeasonTheme(canChooseSeason);
  return season;
}

/**
 * Зворотна сумісність для старих компонентів, що очікують boolean.
 */
export function useWinterSeason(): boolean {
  return useActiveSeason() === 'q1';
}