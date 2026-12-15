import type { Forecast } from '../types';
import { fmtRange, fmtTemp, fmtTime } from '../lib/format';
import { weatherLabel } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import { cn } from './ui';

interface CurrentWeatherProps {
  forecast: Forecast;
  className?: string;
}

export function CurrentWeather({ forecast, className }: CurrentWeatherProps) {
  const { current, daily } = forecast;
  const min = daily.temperature_2m_min[0] ?? current.temperature_2m;
  const max = daily.temperature_2m_max[0] ?? current.temperature_2m;
  const label = weatherLabel(current.weather_code);
  const isDay = Boolean(current.is_day);

  return (
    <section className={cn('glass card-pad flex flex-row items-center justify-between gap-4 sm:gap-6', className)} aria-label="Текущая погода">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="overline">Сейчас</span>
          <span className="h-1 w-1 rounded-full bg-[var(--muted)]" aria-hidden="true" />
          <span className="caption tnum">{fmtTime(current.time)} · местное время</span>
        </div>

        <div className="mt-3 flex items-start">
          <span className="display tnum text-[60px] sm:text-[80px]" aria-label={`${fmtTemp(current.temperature_2m)}`}>
            {fmtTemp(current.temperature_2m, false)}
          </span>
          <span className="display mt-1 text-[30px] text-[var(--muted)] sm:text-[40px]" aria-hidden="true">
            °
          </span>
        </div>

        <p className="mt-1 text-[18px] font-semibold tracking-[-0.01em]">{label}</p>
        <p className="caption mt-1.5">
          Ощущается как {fmtTemp(current.apparent_temperature)} · Сегодня {fmtRange(min, max)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-3">
        <div
          className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent-soft)] sm:h-28 sm:w-28"
          role="img"
          aria-label={`${label}, ${isDay ? 'день' : 'ночь'}`}
        >
          <WeatherIcon
            code={current.weather_code}
            isDay={isDay}
            size={64}
            strokeWidth={1.25}
            className="h-[52px] w-[52px] text-[var(--text)] sm:h-16 sm:w-16"
            decorative
          />
        </div>
        <span className="caption hidden sm:inline">{isDay ? 'Светлое время суток' : 'Тёмное время суток'}</span>
      </div>
    </section>
  );
}
