import { Sunrise, X } from 'lucide-react';

interface SummaryBannerProps {
  text: string;
  cityName: string;
  dateLabel: string;
  onDismiss: () => void;
}

export function SummaryBanner({ text, cityName, dateLabel, onDismiss }: SummaryBannerProps) {
  return (
    <section className="glass-strong animate-rise mt-4 flex min-w-0 items-start gap-3 p-4 sm:p-5" role="status" aria-live="polite" aria-label="Сводка на день">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
        <Sunrise size={20} strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="overline">Сводка на день</span>
          <span className="caption">
            {cityName} · {dateLabel}
          </span>
        </div>
        <p className="text-wrap-pretty mt-1 text-[15px] leading-relaxed">{text}</p>
      </div>
      <button type="button" className="icon-btn icon-btn-plain -mr-2 -mt-2" onClick={onDismiss} aria-label="Скрыть сводку">
        <X size={18} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </section>
  );
}
