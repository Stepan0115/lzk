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
    <section
      className={cn('glass flex min-w-0 flex-col p-4 sm:p-[var(--pad-card)]', className)}
      aria-label="Текущая погода"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="overline">Сейчас</span>
            <span className="h-1 w-1 rounded-full bg-[var(--muted)]" aria-hidden="true" />
            <span className="caption tnum text-[12.5px] sm:text-[13px]">{fmtTime(current.time)} · местное время</span>
          </div>

          <div className="mt-2 flex items-start sm:mt-3">
            <span
              className="display tnum text-[54px] leading-[0.95] sm:text-[80px]"
              aria-label={`${fmtTemp(current.temperature_2m)}`}
            >
              {fmtTemp(current.temperature_2m, false)}
            </span>
            <span
              className="display mt-0.5 text-[27px] text-[var(--muted)] sm:mt-1 sm:text-[40px]"
              aria-hidden="true"
            >
              °
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2 sm:gap-3">
          <div
            className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[var(--accent-soft)] sm:h-28 sm:w-28"
            role="img"
            aria-label={`${label}, ${isDay ? 'день' : 'ночь'}`}
          >
            <WeatherIcon
              code={current.weather_code}
              isDay={isDay}
              size={52}
              strokeWidth={1.25}
              className="h-11 w-11 text-[var(--text)] sm:h-16 sm:w-16"
              decorative
            />
          </div>
          <span className="caption hidden sm:inline">{isDay ? 'Светлое время суток' : 'Тёмное время суток'}</span>
        </div>
      </div>

      <p className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em] sm:mt-1 sm:text-[18px]">{label}</p>
      <p className="caption mt-1 text-[12.5px] sm:mt-1.5 sm:text-[13px]">
        Ощущается как {fmtTemp(current.apparent_temperature)} · Сегодня {fmtRange(min, max)}
      </p>
    </section>
  );
}
