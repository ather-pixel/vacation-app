'use client';

import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'winter_theme_enabled';

/**
 * Автовизначення зимового сезону (грудень, січень, лютий).
 */
export function isCalendarWinter(): boolean {
  const month = new Date().getMonth(); // 0 = січень, 11 = грудень
  return month === 11 || month === 0 || month === 1;
}

/**
 * Зворотна сумісність для інших компонентів (VacationBooking, AdminDashboard).
 * Враховує ручний перемикач користувача у localStorage.
 */
export function useWinterSeason(): boolean {
  const [enabled, setEnabled] = useState(false);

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

/**
 * Хук для кнопки-перемикача зимової теми в шапці та на сторінці входу.
 */
export function useWinterSeasonToggle() {
  const isWinter = useWinterSeason();

  const toggleWinter = useCallback(() => {
    const next = !isWinter;
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // ігноруємо, якщо localStorage заблокований
    }
    window.dispatchEvent(new Event('winter-theme-change'));
  }, [isWinter]);

  return { isWinter, toggleWinter };
}