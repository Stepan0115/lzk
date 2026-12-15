import { Cloud, Droplets, Eye, Gauge, Sun, Wind } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Forecast } from '../types';
import {
  cloudHint,
  fmtNumber,
  fmtVisibility,
  fmtWind,
  humidityHint,
  pressureHint,
  uvLabel,
  visibilityHint,
} from '../lib/format';
import { cn } from './ui';

interface DetailsGridProps {
  forecast: Forecast;
  className?: string;
}

interface DetailItem {
  key: string;
  title: string;
  icon: LucideIcon;
  value: string;
  sub: string;
}

export function DetailsGrid({ forecast, className }: DetailsGridProps) {
  const { current, daily } = forecast;
  const uv = daily.uv_index_max[0] ?? 0;
  const pressure = Math.round(current.pressure_msl * 0.750061683);

  const items: DetailItem[] = [
    {
      key: 'wind',
      title: 'Ветер',
      icon: Wind,
      value: fmtWind(current.wind_speed_10m),
      sub: `Порывы до ${fmtWind(current.wind_gusts_10m)}`,
    },
    {
      key: 'humidity',
      title: 'Влажность',
      icon: Droplets,
      value: `${Math.round(current.relative_humidity_2m)}%`,
      sub: humidityHint(current.relative_humidity_2m),
    },
    {
      key: 'pressure',
      title: 'Давление',
      icon: Gauge,
      value: `${pressure} мм`,
      sub: `рт. ст. · ${pressureHint(current.pressure_msl).toLowerCase()}`,
    },
    {
      key: 'uv',
      title: 'УФ-индекс',
      icon: Sun,
      value: fmtNumber(uv, 0),
      sub: `${uvLabel(uv)} · макс. за день`,
    },
    {
      key: 'visibility',
      title: 'Видимость',
      icon: Eye,
      value: fmtVisibility(current.visibility),
      sub: visibilityHint(current.visibility),
    },
    {
      key: 'cloud',
      title: 'Облачность',
      icon: Cloud,
      value: `${Math.round(current.cloud_cover)}%`,
      sub: cloudHint(current.cloud_cover),
    },
  ];

  return (
    <section className={cn('min-w-0', className)} aria-label="Детали погоды">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="h2">Детали</h2>
        <span className="caption">Сейчас</span>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {items.map((item) => {
          const ItemIcon = item.icon;
          return (
            <li key={item.key} className="glass flex min-w-0 flex-col p-4 sm:p-5 xl:p-4">
              <div className="flex items-center gap-1.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
                  <ItemIcon size={15} strokeWidth={1.5} />
                </span>
                <span className="overline whitespace-nowrap tracking-[0.03em]">{item.title}</span>
              </div>
              <div className="tnum font-display mt-3 text-[26px] font-semibold leading-none tracking-[-0.02em]">{item.value}</div>
              <div className="caption mt-2 leading-snug">{item.sub}</div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
