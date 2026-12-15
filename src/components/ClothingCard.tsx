import { Shirt, Snowflake, Sun, Thermometer, Umbrella, Wind } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import type { ClothingTag, Forecast } from '../types';
import { adviceForForecast } from '../lib/clothing';
import { fmtRange, fmtTemp } from '../lib/format';
import { weatherLabel } from '../lib/weather';
import { cn } from './ui';

const TAG_META: Record<ClothingTag, { label: string; icon: LucideIcon }> = {
  snow: { label: 'Снег', icon: Snowflake },
  umbrella: { label: 'Зонт', icon: Umbrella },
  warm: { label: 'Шапка', icon: Thermometer },
  wind: { label: 'Ветер', icon: Wind },
  sun: { label: 'Солнце', icon: Sun },
};

interface ClothingCardProps {
  forecast: Forecast;
  className?: string;
}

export function ClothingCard({ forecast, className }: ClothingCardProps) {
  const advice = useMemo(() => adviceForForecast(forecast), [forecast]);
  const { current, daily } = forecast;
  const dayLabel = weatherLabel(daily.weather_code[0] ?? current.weather_code).toLowerCase();
  const range = fmtRange(daily.temperature_2m_min[0] ?? current.temperature_2m, daily.temperature_2m_max[0] ?? current.temperature_2m);
  const hasTags = advice.tags.length > 0;

  return (
    <section className={cn('glass flex min-w-0 flex-col p-4 sm:p-[var(--pad-card)]', className)} aria-label="Совет по одежде">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] sm:h-9 sm:w-9"
            aria-hidden="true"
          >
            <Shirt size={17} strokeWidth={1.5} className="sm:h-[18px] sm:w-[18px]" />
          </span>
          <h2 className="h2 text-[19px] sm:text-[22px]">Что надеть</h2>
        </div>
        <span className="caption whitespace-nowrap text-[12.5px] sm:text-[13px]">по ощущению {fmtTemp(current.apparent_temperature)}</span>
      </div>

      <p className="text-wrap-pretty mt-2.5 text-[15px] leading-[1.45] sm:mt-4 sm:text-[17px] sm:leading-[1.5]">{advice.text}</p>

      <div
        className={cn(
          'mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-col sm:items-stretch sm:gap-3 sm:pt-5',
          hasTags ? 'pt-3' : 'hidden sm:flex',
        )}
      >
        {hasTags ? (
          <ul className="flex flex-wrap gap-1.5 sm:gap-2" aria-label="Что взять с собой">
            {advice.tags.map((tag) => {
              const meta = TAG_META[tag];
              const TagIcon = meta.icon;
              return (
                <li
                  key={tag}
                  className="chip chip-static h-7 cursor-default px-2.5 text-[12.5px] hover:bg-[var(--glass)] hover:text-[var(--text)] sm:h-8 sm:px-3 sm:text-[13px]"
                >
                  <TagIcon size={13} strokeWidth={1.5} aria-hidden="true" />
                  {meta.label}
                </li>
              );
            })}
          </ul>
        ) : null}
        <p className="caption hidden sm:block">
          Сегодня {range}, {dayLabel}
        </p>
      </div>
    </section>
  );
}
