import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudHail,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { weatherKind } from '../lib/weather';
import type { WeatherKind } from '../lib/weather';

const ICONS: Record<WeatherKind, { day: LucideIcon; night?: LucideIcon }> = {
  clear: { day: Sun, night: Moon },
  partly: { day: CloudSun, night: CloudMoon },
  cloudy: { day: Cloud, night: Cloud },
  fog: { day: CloudFog, night: CloudFog },
  drizzle: { day: CloudDrizzle, night: CloudDrizzle },
  rain: { day: CloudRain, night: CloudRain },
  snow: { day: CloudSnow, night: CloudSnow },
  thunder: { day: CloudLightning, night: CloudLightning },
};

interface WeatherIconProps {
  code: number;
  isDay: boolean;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Для крупного декоративного знака — скрыть от скринридеров (подпись есть рядом) */
  decorative?: boolean;
  label?: string;
}

/** Иконка погоды из Lucide: линейная, штрих 1.5, цвет — currentColor */
export function WeatherIcon({ code, isDay, size = 20, strokeWidth = 1.5, className, decorative = true, label }: WeatherIconProps) {
  // 96/99 — гроза с градом: используем CloudHail, если ночь/день не важны
  const kind = weatherKind(code);
  const hail = code === 96 || code === 99;
  const entry = ICONS[kind];
  const IconComponent = hail ? CloudHail : isDay ? entry.day : (entry.night ?? entry.day);

  return (
    <IconComponent
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : (label ?? 'Погода')}
      role={decorative ? undefined : 'img'}
    />
  );
}
