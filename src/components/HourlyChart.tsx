import { useId, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Forecast } from '../types';
import { clamp, fmtTemp, fmtWind } from '../lib/format';
import { buildHourPoints, weatherLabel } from '../lib/weather';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { cn } from './ui';

interface HourlyChartProps {
  forecast: Forecast;
  className?: string;
}

export function HourlyChart({ forecast, className }: HourlyChartProps) {
  const points = useMemo(() => buildHourPoints(forecast), [forecast]);
  const isDesktop = useMediaQuery('(min-width: 640px)');
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const rawId = useId();
  const gradientId = `hourly-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (points.length === 0) return null;

  const W = isDesktop ? 920 : 360;
  const H = isDesktop ? 232 : 216;
  const padX = isDesktop ? 34 : 16;
  const top = 36;
  const barsBaseline = H - 46;
  const tempBottom = barsBaseline - 28;
  const n = points.length;

  const temps = points.map((p) => p.temp);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const minV = minTemp - 1;
  const maxV = maxTemp + 1;

  const x = (i: number) => padX + (i / Math.max(1, n - 1)) * (W - padX * 2);
  const y = (v: number) => top + ((maxV - v) / (maxV - minV)) * (tempBottom - top);

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.temp).toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${x(n - 1).toFixed(1)} ${tempBottom} L ${x(0).toFixed(1)} ${tempBottom} Z`;

  // На телефоне подписи реже (каждые 4 часа), чтобы «сейчас» и время не налезали друг на друга
  const labelStep = isDesktop ? (n > 16 ? 3 : 2) : 4;
  const labelIndices: number[] = [];
  for (let i = 0; i < n; i += labelStep) labelIndices.push(i);

  const barW = Math.max(3, Math.min(isDesktop ? 14 : 6, ((W - padX * 2) / Math.max(1, n - 1)) * 0.42));
  const fontSize = isDesktop ? 12 : 11;
  const hoverPoint = hover != null ? points[clamp(hover, 0, n - 1)] : null;
  const hoverX = hover != null ? x(clamp(hover, 0, n - 1)) : 0;

  const updateHover = (clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return;
    const px = ((clientX - rect.left) / rect.width) * W;
    const ratio = (px - padX) / (W - padX * 2);
    setHover(Math.round(clamp(ratio, 0, 1) * (n - 1)));
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => updateHover(event.clientX);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => updateHover(event.clientX);

  return (
    <section className={cn('glass card-pad', className)} aria-label="Почасовой прогноз">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="h2">Ближайшие 24 часа</h2>
          <p className="caption mt-1">Температура и вероятность осадков</p>
        </div>
        <div className="caption tnum flex min-h-[20px] flex-wrap items-center gap-x-1.5 text-right" aria-live="off">
          {hoverPoint ? (
            <>
              <span className="font-semibold text-[var(--text)]">{hoverPoint.hour}</span>
              <span aria-hidden="true">·</span>
              <span>{fmtTemp(hoverPoint.temp)}</span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline">{weatherLabel(hoverPoint.code).toLowerCase()}</span>
              <span aria-hidden="true">·</span>
              <span>осадки {hoverPoint.prob}%</span>
              <span aria-hidden="true">·</span>
              <span>ветер {fmtWind(hoverPoint.wind)}</span>
            </>
          ) : (
            <span className="hidden sm:inline">Наведите курсор на график — покажем детали часа</span>
          )}
        </div>
      </div>

      <div
        ref={wrapRef}
        className="mt-3 select-none"
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerLeave={() => setHover(null)}
        onPointerCancel={() => setHover(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-pan-y"
          role="img"
          aria-label={`График температуры на 24 часа: от ${fmtTemp(minTemp)} до ${fmtTemp(maxTemp)}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--text)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--text)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* горизонтальные линии сетки */}
          <line x1={padX} x2={W - padX} y1={y(maxTemp)} y2={y(maxTemp)} stroke="var(--line)" strokeWidth="1" strokeDasharray="3 5" />
          <line x1={padX} x2={W - padX} y1={y(minTemp)} y2={y(minTemp)} stroke="var(--line)" strokeWidth="1" strokeDasharray="3 5" />

          {/* столбики вероятности осадков */}
          {points.map((p, i) => {
            const prob = clamp(p.prob ?? 0, 0, 100);
            if (prob <= 0) return null;
            const h = Math.max(1.5, (prob / 100) * 18);
            return (
              <rect
                key={`bar-${p.time}`}
                x={x(i) - barW / 2}
                y={barsBaseline - h}
                width={barW}
                height={h}
                rx={Math.min(1.5, barW / 2)}
                fill="var(--precip-bar)"
              />
            );
          })}

          {/* область и линия температуры */}
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path d={linePath} fill="none" stroke="var(--text)" strokeWidth={isDesktop ? 2.25 : 2} strokeLinecap="round" strokeLinejoin="round" />

          {/* подписи температур и времени */}
          {labelIndices.map((i) => {
            const p = points[i];
            const cx = x(i);
            const anchor = i === 0 ? 'start' : 'middle';
            return (
              <g key={`label-${p.time}`}>
                <circle cx={cx} cy={y(p.temp)} r={i === 0 ? 4 : 2.75} fill="var(--text)" stroke="var(--bg)" strokeWidth="1.5" />
                <text
                  x={cx}
                  y={y(p.temp) - 11}
                  textAnchor={anchor}
                  fontSize={fontSize}
                  fontWeight={600}
                  fill="var(--text)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtTemp(p.temp)}
                </text>
                <text
                  x={cx}
                  y={H - 12}
                  textAnchor={anchor}
                  fontSize={fontSize}
                  fontWeight={500}
                  fill="var(--muted)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {i === 0 ? 'сейчас' : p.hour}
                </text>
              </g>
            );
          })}

          {/* маркер выбранного часа */}
          {hoverPoint ? (
            <g pointerEvents="none">
              <line x1={hoverX} x2={hoverX} y1={top - 6} y2={barsBaseline} stroke="var(--text)" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={hoverX} cy={y(hoverPoint.temp)} r="6" fill="var(--text)" stroke="var(--bg)" strokeWidth="2" />
            </g>
          ) : null}
        </svg>
      </div>
    </section>
  );
}
