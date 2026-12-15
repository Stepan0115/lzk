import { Wind } from 'lucide-react';
import type { AirQualityResponse } from '../types';
import { aqiInfo, clamp, fmtNumber } from '../lib/format';
import { cn } from './ui';

interface AirQualityCardProps {
  air: AirQualityResponse | null;
  className?: string;
}

interface Pollutant {
  label: string;
  value: number | null | undefined;
}

function fmtConcentration(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return fmtNumber(value, value < 10 ? 1 : 0);
}

export function AirQualityCard({ air, className }: AirQualityCardProps) {
  const current = air?.current ?? null;
  const aqi = current?.european_aqi ?? null;
  const info = aqiInfo(aqi);
  const hasData = aqi != null;

  const pollutants: Pollutant[] = [
    { label: 'PM2.5', value: current?.pm2_5 },
    { label: 'PM10', value: current?.pm10 },
    { label: 'NO₂', value: current?.nitrogen_dioxide },
    { label: 'O₃', value: current?.ozone },
  ];

  return (
    <section className={cn('glass card-pad flex min-w-0 flex-1 flex-col', className)} aria-label="Качество воздуха">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="h2">Воздух</h2>
        <span className="caption">Европейский AQI</span>
      </div>

      {hasData ? (
        <>
          <div className="mt-3 flex items-end gap-3">
            <span className="display tnum text-[46px]">{Math.round(aqi)}</span>
            <div className="pb-1.5">
              <div className="text-[17px] font-semibold leading-tight">{info.label}</div>
              <div className="caption leading-snug">{info.hint}</div>
            </div>
          </div>

          <div className="mt-3" role="img" aria-label={`Индекс качества воздуха ${Math.round(aqi)} из 100`}>
            <div className="relative h-1.5 rounded-full bg-[var(--line)]">
              <div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ width: `${clamp(aqi, 0, 100)}%`, background: 'var(--grad-progress)' }}
              />
            </div>
            <div className="caption tnum mt-1 flex justify-between text-[12px]">
              <span>0 · чисто</span>
              <span>50</span>
              <span>100 · опасно</span>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--line)] pt-4 sm:grid-cols-4">
            {pollutants.map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="overline">{item.label}</dt>
                <dd className="tnum mt-0.5 whitespace-nowrap text-[15px] font-medium leading-tight">
                  {fmtConcentration(item.value)}
                  <span className="caption ml-1 text-[12px]">мкг/м³</span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <Wind size={32} strokeWidth={1.5} className="text-[var(--muted)]" aria-hidden="true" />
          <p className="text-[15px] font-medium">Нет данных о качестве воздуха</p>
          <p className="caption max-w-[34ch]">Сервис Open-Meteo не прислал индекс для этого города. Остальной прогноз работает как обычно.</p>
        </div>
      )}
    </section>
  );
}
