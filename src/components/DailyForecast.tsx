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
    <section className={cn('glass card-pad flex flex-col', className)} aria-label="Прогноз на 7 дней">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="h2">7 дней</h2>
        <span className="caption">мин / макс</span>
      </div>

      <ul className="mt-3 flex flex-1 flex-col justify-between">
        {days.map((day, index) => {
          const left = ((day.min - minAll) / span) * 100;
          const width = Math.max(6, ((day.max - day.min) / span) * 100);
          const label = weatherLabel(day.code);
          return (
            <li
              key={day.date}
              className={cn(
                'grid grid-cols-[68px_24px_44px_minmax(0,1fr)_66px] items-center gap-x-1.5 py-[var(--row-pad)] sm:grid-cols-[104px_28px_58px_minmax(0,1fr)_92px] sm:gap-x-3',
                index > 0 && 'border-t border-[var(--line)]',
              )}
            >
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium leading-tight sm:text-[15px]">
                  {index === 0 ? 'Сегодня' : capitalize(fmtDayShort(day.date))}
                </div>
                <div className="caption tnum text-[12px] leading-tight sm:text-[13px]">{fmtDateShort(day.date)}</div>
              </div>

              <span className="flex items-center justify-center text-[var(--text)]" title={label} role="img" aria-label={label}>
                <WeatherIcon code={day.code} isDay size={22} decorative />
              </span>

              <div className="caption tnum flex items-center gap-1" title={`Вероятность осадков ${day.precipProb}%`}>
                <Droplets size={13} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                <span className={day.precipProb > 0 ? 'text-[var(--text)]' : undefined}>{day.precipProb > 0 ? `${day.precipProb}%` : '—'}</span>
              </div>

              <div className="relative h-1.5 rounded-full bg-[var(--line)]" aria-hidden="true">
                <div
                  className="absolute inset-y-0 rounded-full"
                  style={{ left: `${left}%`, width: `${width}%`, background: 'var(--grad-ring)' }}
                />
              </div>

              <div className="tnum whitespace-nowrap text-right text-[14px] sm:text-[15px]" aria-label={`от ${fmtTemp(day.min)} до ${fmtTemp(day.max)}`}>
                <span className="text-[var(--muted)]">{fmtTemp(day.min)}</span>{' '}
                <span className="font-semibold">{fmtTemp(day.max)}</span>
              </div>
              <span className="sr-only">{fmtRange(day.min, day.max)}, {label.toLowerCase()}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
