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

/** Шаг между часами на телефоне: подписи каждого часа не налезают друг на друга. */
const MOBILE_STEP = 58;

export function HourlyChart({ forecast, className }: HourlyChartProps) {
  const points = useMemo(() => buildHourPoints(forecast), [forecast]);
  const isDesktop = useMediaQuery('(min-width: 640px)');
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const rawId = useId();
  const gradientId = `hourly-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (points.length === 0) return null;

  const n = points.length;
  // На телефоне график шире экрана и листается пальцем: на каждый час свой столбец.
  const W = isDesktop ? 920 : 28 * 2 + (n - 1) * MOBILE_STEP;
  const H = isDesktop ? 232 : 208;
  const padX = isDesktop ? 34 : 28;
  const top = 36;
  const barsBaseline = H - 46;
  const tempBottom = barsBaseline - 28;

  const temps = points.map((p) => p.temp);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const minV = minTemp - 1;
  const maxV = maxTemp + 1;

  const x = (i: number) => padX + (i / Math.max(1, n - 1)) * (W - padX * 2);
  const y = (v: number) => top + ((maxV - v) / (maxV - minV)) * (tempBottom - top);

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.temp).toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${x(n - 1).toFixed(1)} ${tempBottom} L ${x(0).toFixed(1)} ${tempBottom} Z`;

  // На телефоне подписан каждый час (график прокручивается), на десктопе — реже, чтобы не тесниться
  const labelIndices: number[] = [];
  if (isDesktop) {
    const labelStep = n > 16 ? 3 : 2;
    for (let i = 0; i < n; i += labelStep) labelIndices.push(i);
  } else {
    for (let i = 0; i < n; i += 1) labelIndices.push(i);
  }

  const barW = isDesktop ? Math.max(3, Math.min(14, ((W - padX * 2) / Math.max(1, n - 1)) * 0.42)) : 7;
  const fontSize = isDesktop ? 12 : 11;

  // На телефоне по умолчанию выбран текущий час — детали всегда видны без наведения
  const active = hover ?? (isDesktop ? null : 0);
  const activeIndex = active != null ? clamp(active, 0, n - 1) : null;
  const activePoint = activeIndex != null ? points[activeIndex] : null;
  const activeX = activeIndex != null ? x(activeIndex) : 0;

  const updateHover = (clientX: number) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return;
    const px = ((clientX - rect.left) / rect.width) * W;
    const ratio = (px - padX) / (W - padX * 2);
    setHover(Math.round(clamp(ratio, 0, 1) * (n - 1)));
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => updateHover(event.clientX);
  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => updateHover(event.clientX);

  const details = activePoint ? (
    <>
      <span className="font-semibold text-[var(--text)]">{activePoint.hour}</span>
      <span aria-hidden="true">·</span>
      <span>{fmtTemp(activePoint.temp)}</span>
      <span aria-hidden="true">·</span>
      <span>{weatherLabel(activePoint.code).toLowerCase()}</span>
      <span aria-hidden="true">·</span>
      <span>осадки {activePoint.prob}%</span>
      <span aria-hidden="true">·</span>
      <span>ветер {fmtWind(activePoint.wind)}</span>
    </>
  ) : null;

  const svg = (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      width={isDesktop ? undefined : W}
      height={isDesktop ? undefined : H}
      className={isDesktop ? 'block h-auto w-full' : 'block h-auto max-w-none'}
      role="img"
      aria-label={`График температуры на 24 часа: от ${fmtTemp(minTemp)} до ${fmtTemp(maxTemp)}`}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setHover(null);
      }}
      onPointerCancel={() => {
        if (isDesktop) setHover(null);
      }}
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
        const anchor = isDesktop && i === 0 ? 'start' : 'middle';
        const isFirst = i === 0;
        return (
          <g key={`label-${p.time}`}>
            <circle cx={cx} cy={y(p.temp)} r={isFirst ? 4 : 2.75} fill="var(--text)" stroke="var(--bg)" strokeWidth="1.5" />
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
              fontWeight={isFirst ? 600 : 500}
              fill={isFirst ? 'var(--text)' : 'var(--muted)'}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {isFirst ? 'сейчас' : p.hour}
            </text>
          </g>
        );
      })}

      {/* маркер выбранного часа */}
      {activePoint && activeIndex != null ? (
        <g pointerEvents="none">
          <line x1={activeX} x2={activeX} y1={top - 6} y2={barsBaseline} stroke="var(--text)" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={activeX} cy={y(activePoint.temp)} r="6" fill="var(--text)" stroke="var(--bg)" strokeWidth="2" />
        </g>
      ) : null}
    </svg>
  );

  return (
    <section className={cn('glass min-w-0 p-4 sm:p-[var(--pad-card)]', className)} aria-label="Почасовой прогноз">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="h2">Ближайшие 24 часа</h2>
          <p className="caption mt-1">
            <span className="hidden sm:inline">Температура и вероятность осадков</span>
            <span className="sm:hidden">Температура и осадки · листайте и коснитесь часа</span>
          </p>
        </div>
        <div className="caption tnum hidden min-h-[20px] flex-wrap items-center gap-x-1.5 text-right sm:flex" aria-live="off">
          {details ?? <span>Наведите курсор на график — покажем детали часа</span>}
        </div>
      </div>

      {/* Детали выбранного часа на телефоне: всегда на виду, обновляются по касанию */}
      {activePoint ? (
        <div className="tnum mt-2.5 flex flex-col gap-0.5 text-[13px] font-medium sm:hidden" aria-live="polite">
          <div className="flex flex-wrap items-center gap-x-1.5">
            <span className="font-semibold">{activePoint.hour}</span>
            <span className="text-muted" aria-hidden="true">·</span>
            <span>{fmtTemp(activePoint.temp)}</span>
            <span className="text-muted" aria-hidden="true">·</span>
            <span>{weatherLabel(activePoint.code).toLowerCase()}</span>
          </div>
          <div className="text-muted">
            осадки {activePoint.prob}% · ветер {fmtWind(activePoint.wind)}
          </div>
        </div>
      ) : null}

      {isDesktop ? (
        <div className="mt-3 select-none">{svg}</div>
      ) : (
        <div className="no-scrollbar -mx-4 mt-2 overflow-x-auto overscroll-x-contain px-4 pb-1 sm:mx-0 sm:mt-3 sm:overflow-visible sm:px-0 sm:pb-0">
          <div className="w-max select-none">{svg}</div>
        </div>
      )}
    </section>
  );
}
