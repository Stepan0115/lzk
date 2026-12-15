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

  return (
    <section className={cn('glass card-pad flex flex-col', className)} aria-label="Совет по одежде">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
            <Shirt size={18} strokeWidth={1.5} />
          </span>
          <h2 className="h2">Что надеть</h2>
        </div>
        <span className="caption whitespace-nowrap">по ощущению {fmtTemp(current.apparent_temperature)}</span>
      </div>

      <p className="text-wrap-pretty mt-4 text-[17px] leading-[1.5]">{advice.text}</p>

      <div className="mt-auto flex flex-col gap-3 pt-5">
        {advice.tags.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Что взять с собой">
            {advice.tags.map((tag) => {
              const meta = TAG_META[tag];
              const TagIcon = meta.icon;
              return (
                <li key={tag} className="chip chip-static h-8 cursor-default hover:bg-[var(--glass)] hover:text-[var(--text)]">
                  <TagIcon size={14} strokeWidth={1.5} aria-hidden="true" />
                  {meta.label}
                </li>
              );
            })}
          </ul>
        ) : null}
        <p className="caption">
          Сегодня {range}, {dayLabel}
        </p>
      </div>
    </section>
  );
}
