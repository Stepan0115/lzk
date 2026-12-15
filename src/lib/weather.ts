import type { DayPoint, Forecast, HourPoint } from '../types';

/** Русские подписи кодам погоды WMO (Open-Meteo) */
const WEATHER_LABELS: Record<number, string> = {
  0: 'Ясно',
  1: 'Преимущественно ясно',
  2: 'Переменная облачность',
  3: 'Пасмурно',
  45: 'Туман',
  48: 'Изморозь',
  51: 'Слабая морось',
  53: 'Морось',
  55: 'Сильная морось',
  56: 'Ледяная морось',
  57: 'Сильная ледяная морось',
  61: 'Небольшой дождь',
  63: 'Дождь',
  65: 'Сильный дождь',
  66: 'Ледяной дождь',
  67: 'Сильный ледяной дождь',
  71: 'Небольшой снег',
  73: 'Снег',
  75: 'Сильный снег',
  77: 'Снежная крупа',
  80: 'Небольшой ливень',
  81: 'Ливень',
  82: 'Сильный ливень',
  85: 'Небольшой снегопад',
  86: 'Сильный снегопад',
  95: 'Гроза',
  96: 'Гроза с градом',
  99: 'Сильная гроза с градом',
};

export const SNOW_CODES = [71, 73, 75, 77, 85, 86];
export const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];

export function weatherLabel(code: number): string {
  return WEATHER_LABELS[code] ?? 'Переменная облачность';
}

export type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'thunder';

export function weatherKind(code: number): WeatherKind {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 61 && code <= 67) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 80 && code <= 82) return 'rain';
  if (code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'thunder';
  return 'cloudy';
}

/** 24 часа, начиная с текущего часа города (время города — из ответа Open-Meteo) */
export function buildHourPoints(forecast: Forecast): HourPoint[] {
  const { hourly, current } = forecast;
  const currentHour = `${current.time.slice(0, 13)}:00`;
  let start = hourly.time.findIndex((t) => t >= currentHour);
  if (start < 0) start = 0;
  const end = Math.min(hourly.time.length, start + 24);

  const points: HourPoint[] = [];
  for (let i = start; i < end; i += 1) {
    points.push({
      time: hourly.time[i],
      hour: hourly.time[i].slice(11, 16),
      temp: hourly.temperature_2m[i] ?? current.temperature_2m,
      feels: hourly.apparent_temperature[i] ?? current.apparent_temperature,
      prob: hourly.precipitation_probability[i] ?? 0,
      precip: hourly.precipitation[i] ?? 0,
      code: hourly.weather_code[i] ?? current.weather_code,
      wind: hourly.wind_speed_10m[i] ?? current.wind_speed_10m,
      uv: hourly.uv_index[i] ?? 0,
      isDay: Boolean(hourly.is_day[i]),
    });
  }
  return points;
}

export function buildDayPoints(forecast: Forecast): DayPoint[] {
  const { daily } = forecast;
  return daily.time.map((date, i) => ({
    date,
    code: daily.weather_code[i] ?? 0,
    max: daily.temperature_2m_max[i] ?? 0,
    min: daily.temperature_2m_min[i] ?? 0,
    sunrise: daily.sunrise[i] ?? '',
    sunset: daily.sunset[i] ?? '',
    uvMax: daily.uv_index_max[i] ?? 0,
    precipSum: daily.precipitation_sum[i] ?? 0,
    precipProb: daily.precipitation_probability_max[i] ?? 0,
    windMax: daily.wind_speed_10m_max[i] ?? 0,
  }));
}

/** Для совета по одежде: берём ближайшие 12 часов, а не весь день. */
export function nearForecast(hours: HourPoint[]): { precipProb: number; codes: number[] } {
  const slice = hours.slice(0, 12);
  return {
    precipProb: Math.max(0, ...slice.map((h) => h.prob ?? 0)),
    codes: [...new Set(slice.map((h) => h.code))],
  };
}
