import { Sunset, Sunrise } from 'lucide-react';
import { useId } from 'react';
import type { Forecast } from '../types';
import { clamp, clockMinutes, daylightMinutes, fmtDuration, fmtTime } from '../lib/format';
import { cn } from './ui';

interface SunCardProps {
  forecast: Forecast;
  className?: string;
}

const CX = 150;
const CY = 104;
const R = 92;

function arcPoint(progress: number): { x: number; y: number } {
  const angle = Math.PI * (1 - clamp(progress, 0, 1));
  return { x: CX + R * Math.cos(angle), y: CY - R * Math.sin(angle) };
}

export function SunCard({ forecast, className }: SunCardProps) {
  const rawId = useId();
  const gradientId = `sun-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const day = forecast.daily;
  const sunrise = day.sunrise[0] ?? '';
  const sunset = day.sunset[0] ?? '';
  const riseMinutes = clockMinutes(sunrise);
  const setMinutes = clockMinutes(sunset);
  const total = Math.max(1, setMinutes - riseMinutes);
  const dayLength = daylightMinutes(sunrise, sunset);

  const nowMinutes = clockMinutes(forecast.current.time);
  const rawProgress = (nowMinutes - riseMinutes) / total;
  const progress = clamp(rawProgress, 0, 1);
  const isNight = rawProgress < 0 || rawProgress > 1;
  const dot = arcPoint(progress);

  return (
    <section className={cn('glass card-pad min-w-0', className)} aria-label="Солнце: восход и закат">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="h2">Солнце</h2>
        <span className="caption tnum">Световой день {fmtDuration(dayLength)}</span>
      </div>

      <svg viewBox="0 0 300 122" className="mx-auto mt-1 h-auto w-full max-w-[340px]" role="img" aria-label={`Солнце ${isNight ? 'за горизонтом' : 'над горизонтом'}, восход в ${fmtTime(sunrise)}, закат в ${fmtTime(sunset)}`}>
        <defs>
          <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={CX - R} y1="0" x2={CX + R} y2="0">
            <stop offset="0%" stopColor="var(--ring-from)" />
            <stop offset="100%" stopColor="var(--ring-to)" />
          </linearGradient>
        </defs>

        {/* трек дуги */}
        <path
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke="var(--line)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* пройденная часть светового дня */}
        <path
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${Math.max(progress, 0.0001)} 1`}
          opacity={progress > 0 ? 1 : 0}
        />

        {/* линия горизонта */}
        <line x1="34" y1={CY} x2="266" y2={CY} stroke="var(--line)" strokeWidth="1" strokeDasharray="3 5" />

        {/* точки восхода и заката */}
        <circle cx={CX - R} cy={CY} r="3" fill="var(--muted)" />
        <circle cx={CX + R} cy={CY} r="3" fill="var(--muted)" />

        {/* солнце */}
        <circle cx={dot.x} cy={dot.y} r="11" fill="var(--accent-soft)" />
        <circle cx={dot.x} cy={dot.y} r="4.5" fill={isNight ? 'var(--muted)' : 'var(--text)'} />
      </svg>

      <div className="mt-1 grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
            <Sunrise size={18} strokeWidth={1.5} />
          </span>
          <div>
            <div className="overline">Восход</div>
            <div className="tnum text-[15px] font-medium leading-tight">{fmtTime(sunrise)}</div>
          </div>
        </div>
        <div className="flex flex-row-reverse items-center gap-2.5 text-right">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
            <Sunset size={18} strokeWidth={1.5} />
          </span>
          <div>
            <div className="overline">Закат</div>
            <div className="tnum text-[15px] font-medium leading-tight">{fmtTime(sunset)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
