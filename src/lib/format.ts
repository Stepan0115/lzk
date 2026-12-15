const MINUS = '−';
const numberRu = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const numberRu0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** −3° / 0° / 21° — с типографским минусом */
export function fmtTemp(value: number | null | undefined, withUnit = true): string {
  if (value == null || Number.isNaN(value)) return '—';
  const rounded = Math.round(value);
  const abs = Math.abs(rounded);
  const sign = rounded < 0 ? MINUS : '';
  return `${sign}${abs}${withUnit ? '°' : ''}`;
}

/** −6…−2° — компактный диапазон для заголовков */
export function fmtRange(min: number, max: number): string {
  return `${fmtTemp(min, false)}…${fmtTemp(max)}`;
}

export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return iso.slice(11, 16);
}

export function fmtNumber(value: number, digits: 0 | 1 = 1): string {
  return digits === 0 ? numberRu0.format(value) : numberRu.format(value);
}

export function fmtWind(value: number): string {
  return `${value >= 10 ? fmtNumber(value, 0) : fmtNumber(value, 1)} м/с`;
}

const DIRECTIONS = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];

export function windDirection(deg: number): string {
  const index = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return DIRECTIONS[index];
}

export function pressureMmHg(hPa: number): string {
  return `${Math.round(hPa * 0.750061683)} мм рт. ст.`;
}

export function fmtVisibility(meters: number): string {
  if (meters >= 1000) {
    const km = meters / 1000;
    return `${km >= 10 ? Math.round(km) : fmtNumber(km, 1)} км`;
  }
  return `${Math.round(meters)} м`;
}

export function fmtDateShort(date: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
    .format(new Date(`${date}T12:00:00`))
    .replace('.', '');
}

export function fmtDayShort(date: string): string {
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short' })
    .format(new Date(`${date}T12:00:00`))
    .replace('.', '');
}

export function fmtDayLong(date: string): string {
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${date}T12:00:00`))
    .replace('.', '');
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Минуты от полуночи для локального времени города (ISO без зоны) */
export function clockMinutes(iso: string): number {
  const hh = Number(iso.slice(11, 13));
  const mm = Number(iso.slice(14, 16));
  return hh * 60 + (Number.isFinite(mm) ? mm : 0);
}

export function daylightMinutes(sunrise: string, sunset: string): number {
  if (!sunrise || !sunset) return 0;
  return Math.max(0, clockMinutes(sunset) - clockMinutes(sunrise));
}

export function fmtDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h > 0) return `${h} ч ${m} мин`;
  return `${m} мин`;
}

export function uvLabel(value: number): string {
  if (value < 3) return 'Низкий';
  if (value < 6) return 'Умеренный';
  if (value < 8) return 'Высокий';
  if (value < 11) return 'Очень высокий';
  return 'Экстремальный';
}

/** Европейский AQI: 0–20 отлично, 20–40 хорошо, 40–60 умеренно, 60–80 плохо, 80–100 очень плохо, >100 критично */
export function aqiInfo(value: number | null | undefined): { label: string; hint: string } {
  if (value == null) return { label: 'Нет данных', hint: 'Сервис не прислал индекс' };
  if (value <= 20) return { label: 'Отлично', hint: 'Воздух чистый' };
  if (value <= 40) return { label: 'Хорошо', hint: 'Можно долго гулять' };
  if (value <= 60) return { label: 'Умеренно', hint: 'Чувствительным — короче прогулки' };
  if (value <= 80) return { label: 'Плохо', hint: 'Лучше сократить время на улице' };
  if (value <= 100) return { label: 'Очень плохо', hint: 'Останьтесь в помещении' };
  return { label: 'Критично', hint: 'Не выходите без нужды' };
}

export function humidityHint(value: number): string {
  if (value < 30) return 'Очень сухо';
  if (value < 60) return 'Комфортно';
  if (value < 80) return 'Влажно';
  return 'Очень влажно';
}

export function pressureHint(hPa: number): string {
  if (hPa < 1000) return 'Пониженное';
  if (hPa > 1025) return 'Повышенное';
  return 'В пределах нормы';
}

export function cloudHint(value: number): string {
  if (value < 20) return 'Ясно';
  if (value < 60) return 'Переменная облачность';
  return 'Пасмурно';
}

export function visibilityHint(meters: number): string {
  if (meters >= 10000) return 'Отличная';
  if (meters >= 4000) return 'Хорошая';
  if (meters >= 1000) return 'Умеренная';
  return 'Плохая';
}

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
