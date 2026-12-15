import type { ClothingAdvice, ClothingTag, Forecast } from '../types';
import { buildHourPoints, nearForecast, RAIN_CODES, SNOW_CODES } from './weather';

export interface ClothingInput {
  /** Ощущаемая температура, °C */
  feels: number;
  /** Ветер, м/с */
  wind: number;
  /** Максимальная вероятность осадков в ближайшие часы, % */
  precipProb: number;
  /** Коды погоды WMO на ближайшие часы */
  codes: number[];
  /** Максимальный УФ-индекс на день */
  uvMax: number;
  /** Сейчас день */
  isDay: boolean;
}

/**
 * Правила «погода → одежда». Текст — 1–2 короткие фразы:
 * первая про одежду по ощущаемой температуре, вторая — про аксессуар по условиям.
 */
export function clothingAdvice(input: ClothingInput): ClothingAdvice {
  const feels = Math.round(input.feels);
  const { wind, precipProb, codes, uvMax, isDay } = input;

  let base: string;
  if (feels <= -20) base = 'Мороз крепчает: пуховик, шапка, шарф и перчатки.';
  else if (feels <= -10) base = 'Очень холодно: пуховик, шапка и перчатки.';
  else if (feels <= -3) base = 'Зимняя куртка, шапка и перчатки — без них будет зябко.';
  else if (feels <= 3) base = 'Тёплая куртка и шапка, утром возможен гололёд.';
  else if (feels <= 8) base = 'Куртка и свитер — на улице прохладно.';
  else if (feels <= 13) base = 'Лёгкая куртка или плотный кардиган.';
  else if (feels <= 18) base = 'Худи или лёгкая куртка, днём комфортно.';
  else if (feels <= 23) base = 'Футболка с длинным рукавом или лёгкая кофта.';
  else if (feels <= 28) base = 'Футболка и лёгкие брюки — тепло.';
  else base = 'Максимально лёгкая одежда и головной убор от солнца.';

  const hasSnow = codes.some((c) => SNOW_CODES.includes(c));
  const hasRain = codes.some((c) => RAIN_CODES.includes(c));
  const snow = hasSnow || (feels <= 1 && precipProb >= 40);
  const rain = !snow && (hasRain || precipProb >= 45);
  const windy = wind >= 10;
  const sun = isDay && uvMax >= 6;

  const tags: ClothingTag[] = [];
  if (snow) tags.push('snow');
  else if (rain) tags.push('umbrella');
  if (feels <= 3) tags.push('warm');
  if (windy) tags.push('wind');
  if (sun) tags.push('sun');

  let extra = '';
  if (snow) extra = 'Снег — выбирайте непромокаемую обувь.';
  else if (rain) extra = 'Возьмите зонт.';
  else if (windy) extra = 'Ветрено — куртка с капюшоном не помешает.';
  else if (sun) extra = 'Солнце активное — крем SPF и очки.';

  return { text: extra ? `${base} ${extra}` : base, tags };
}

/** Совет по текущему состоянию и ближайшим 12 часам */
export function adviceForForecast(forecast: Forecast): ClothingAdvice {
  const hours = buildHourPoints(forecast);
  const near = nearForecast(hours);
  return clothingAdvice({
    feels: forecast.current.apparent_temperature,
    wind: forecast.current.wind_speed_10m,
    precipProb: near.precipProb,
    codes: [forecast.current.weather_code, ...near.codes],
    uvMax: forecast.daily.uv_index_max[0] ?? 0,
    isDay: Boolean(forecast.current.is_day),
  });
}
