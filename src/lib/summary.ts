import type { Forecast } from '../types';
import { adviceForForecast } from './clothing';
import { fmtRange } from './format';
import { weatherLabel } from './weather';

/** Короткая сводка на день: диапазон температур, погода и совет по одежде */
export function buildDailySummary(forecast: Forecast): string {
  const day = forecast.daily;
  const label = weatherLabel(day.weather_code[0] ?? 0).toLowerCase();
  const range = fmtRange(day.temperature_2m_min[0] ?? 0, day.temperature_2m_max[0] ?? 0);
  const advice = adviceForForecast(forecast);
  return `Сегодня ${range}, ${label}. ${advice.text}`;
}
