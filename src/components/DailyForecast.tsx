import { Droplets } from 'lucide-react';
import { useMemo } from 'react';
import type { Forecast } from '../types';
import { capitalize, fmtDateShort, fmtDayShort, fmtTemp, fmtRange } from '../lib/format';
import { buildDayPoints, weatherLabel } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import { cn } from './ui';

interface DailyForecastProps {
  forecast: Forecast;
  className?: string;
}

export function DailyForecast({ forecast, className }: DailyForecastProps) {
  const days = useMemo(() => buildDayPoints(forecast), [forecast]);
  const minAll = Math.min(...days.map((d) => d.min));
  const maxAll = Math.max(...days.map((d) => d.max));
  const span = Math.max(1, maxAll - minAll);

  return (
    <section className={cn('glass flex min-w-0 flex-col p-4 sm:p-[var(--pad-card)]', className)} aria-label="Прогноз на 7 дней">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="h2">7 дней</h2>
        <span className="caption">мин / макс</span>
      </div>

      <ul className="mt-2 flex flex-1 flex-col sm:mt-3">
        {days.map((day, index) => {
          const left = ((day.min - minAll) / span) * 100;
          const width = Math.max(6, ((day.max - day.min) / span) * 100);
          const label = weatherLabel(day.code);
          const dayTitle = index === 0 ? 'Сегодня' : capitalize(fmtDayShort(day.date));
          const dateLabel = fmtDateShort(day.date);
          const probLabel = day.precipProb > 0 ? `${day.precipProb}%` : '—';
          const bar = (
            <div className="relative h-1.5 flex-1 rounded-full bg-[var(--line)]" aria-hidden="true">
              <div
                className="absolute inset-y-0 rounded-full"
                style={{ left: `${left}%`, width: `${width}%`, background: 'var(--grad-ring)' }}
              />
            </div>
          );

          return (
            <li
              key={day.date}
              className={cn(
                'py-3 first:pt-1 last:pb-0 sm:grid sm:grid-cols-[104px_28px_58px_minmax(0,1fr)_92px] sm:items-center sm:gap-x-3 sm:py-[var(--row-pad)]',
                index > 0 && 'border-t border-[var(--line)]',
              )}
            >
              {/* Телефон: крупнее и понятнее — день, описание, осадки, температуры и общая шкала */}
              <div className="sm:hidden">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold leading-tight">{dayTitle}</div>
                    <div className="caption tnum text-[12.5px] leading-tight">{dateLabel}</div>
                  </div>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--text)]"
                    aria-hidden="true"
                  >
                    <WeatherIcon code={day.code} isDay size={24} decorative />
                  </span>
                  <div
                    className="tnum shrink-0 whitespace-nowrap text-right text-[15px]"
                    aria-label={`от ${fmtTemp(day.min)} до ${fmtTemp(day.max)}`}
                  >
                    <span className="text-[var(--muted)]">{fmtTemp(day.min)}</span>{' '}
                    <span className="text-[17px] font-semibold">{fmtTemp(day.max)}</span>
                  </div>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="caption truncate text-[13px]">{label}</span>
                  <span
                    className={cn('caption tnum flex shrink-0 items-center gap-1 text-[13px]', day.precipProb > 0 && 'text-[var(--text)]')}
                    title={`Вероятность осадков ${day.precipProb}%`}
                  >
                    <Droplets size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                    {probLabel}
                  </span>
                </div>
                <div className="mt-2 flex">{bar}</div>
              </div>

              {/* Десктоп: компактная строка в пять колонок */}
              <div className="hidden min-w-0 sm:block">
                <div className="truncate text-[15px] font-medium leading-tight">{dayTitle}</div>
                <div className="caption tnum text-[13px] leading-tight">{dateLabel}</div>
              </div>

              <span className="hidden items-center justify-center text-[var(--text)] sm:flex" title={label} aria-hidden="true">
                <WeatherIcon code={day.code} isDay size={22} decorative />
              </span>

              <div className="caption tnum hidden items-center gap-1 sm:flex" title={`Вероятность осадков ${day.precipProb}%`}>
                <Droplets size={13} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                <span className={day.precipProb > 0 ? 'text-[var(--text)]' : undefined}>{probLabel}</span>
              </div>

              <div className="hidden sm:flex">{bar}</div>

              <div
                className="tnum hidden whitespace-nowrap text-right text-[15px] sm:block"
                aria-label={`от ${fmtTemp(day.min)} до ${fmtTemp(day.max)}`}
              >
                <span className="text-[var(--muted)]">{fmtTemp(day.min)}</span>{' '}
                <span className="font-semibold">{fmtTemp(day.max)}</span>
              </div>
              <span className="sr-only">
                {fmtRange(day.min, day.max)}, {label.toLowerCase()}, вероятность осадков {day.precipProb}%
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
