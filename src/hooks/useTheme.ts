import { useEffect, useState } from 'react';
import type { Density, ThemeMode } from '../types';

type ResolvedTheme = 'light' | 'dark';

const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#AEB5BF',
  dark: '#161A1F',
};

/**
 * Применяет тему и плотность к <html data-theme data-density>.
 * Тема «auto» следует системной и реагирует на её смену.
 */
export function useTheme(mode: ThemeMode, density: Density): ResolvedTheme {
  const [resolved, setResolved] = useState<ResolvedTheme>(() => {
    if (typeof window === 'undefined') return 'light';
    if (mode === 'auto') return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return mode;
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const next: ResolvedTheme = mode === 'dark' || (mode === 'auto' && media.matches) ? 'dark' : 'light';
      setResolved(next);
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[next]);
    };

    apply();
    if (mode !== 'auto') return undefined;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [mode]);

  useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);

  return resolved;
}
