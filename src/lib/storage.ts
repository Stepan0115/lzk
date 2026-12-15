import type { CachedWeather, City, Settings } from '../types';

/**
 * Ключи localStorage. Префикс «lzk:» — исторический (первое имя приложения):
 * оставлен, чтобы после переименования в Step11kk Weather не потерять
 * сохранённые города, настройки и кэш прогноза у уже установленных копий.
 */
export const STORAGE = {
  settings: 'lzk:settings',
  cities: 'lzk:cities',
  selected: 'lzk:selected',
  summaryPrefix: 'lzk:summary:',
  cachePrefix: 'lzk:cache:',
  geoPromptDone: 'lzk:prompt-geo',
  notifyPromptDone: 'lzk:prompt-notify',
} as const;

export const DEFAULT_CITY: City = {
  id: 'city:moscow',
  name: 'Москва',
  region: 'Москва',
  country: 'Россия',
  countryCode: 'RU',
  lat: 55.7558,
  lon: 37.6173,
  timezone: 'Europe/Moscow',
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  density: 'comfy',
  summaryEnabled: true,
  summaryTime: '07:30',
};

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* хранилище недоступно или переполнено — приложение продолжает работать */
  }
}

export function cacheKey(lat: number, lon: number): string {
  return `${STORAGE.cachePrefix}${lat.toFixed(2)}:${lon.toFixed(2)}`;
}

export function readWeatherCache(lat: number, lon: number): CachedWeather | null {
  const cached = loadJSON<CachedWeather | null>(cacheKey(lat, lon), null);
  if (!cached || !cached.forecast || !cached.forecast.current) return null;
  return cached;
}

export function writeWeatherCache(lat: number, lon: number, value: CachedWeather): void {
  saveJSON(cacheKey(lat, lon), value);
}

export function normalizeSettings(raw: Partial<Settings> | null | undefined): Settings {
  const value = raw ?? {};
  return {
    theme: value.theme === 'light' || value.theme === 'dark' || value.theme === 'auto' ? value.theme : DEFAULT_SETTINGS.theme,
    density: value.density === 'compact' ? 'compact' : 'comfy',
    summaryEnabled: typeof value.summaryEnabled === 'boolean' ? value.summaryEnabled : DEFAULT_SETTINGS.summaryEnabled,
    summaryTime: /^\d{2}:\d{2}$/.test(value.summaryTime ?? '') ? (value.summaryTime as string) : DEFAULT_SETTINGS.summaryTime,
  };
}
