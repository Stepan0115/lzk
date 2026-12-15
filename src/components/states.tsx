import { CircleAlert, CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { APP_NAME, AUTHOR_NAME, AUTHOR_URL } from '../lib/brand';
import { cn, Ring } from './ui';

/* ============================ Skeleton ============================ */

function SkeletonCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('glass card-pad', className)} aria-hidden="true">
      {children}
    </div>
  );
}

/** Повторяет реальную сетку дашборда, чтобы не было скачков layout при загрузке */
export function DashboardSkeleton() {
  return (
    <>
      <p className="sr-only" role="status">
        Загружаем прогноз погоды…
      </p>

      <SkeletonCard className="lg:col-span-7">
        <div className="skeleton h-3 w-28" />
        <div className="skeleton mt-5 h-16 w-40" />
        <div className="skeleton mt-4 h-5 w-44" />
        <div className="skeleton mt-2.5 h-4 w-64 max-w-full" />
      </SkeletonCard>

      <SkeletonCard className="lg:col-span-5">
        <div className="flex items-center gap-2.5">
          <div className="skeleton h-9 w-9 rounded-full" />
          <div className="skeleton h-5 w-36" />
        </div>
        <div className="skeleton mt-4 h-5 w-full" />
        <div className="skeleton mt-2 h-5 w-4/5" />
        <div className="skeleton mt-5 h-7 w-44" />
      </SkeletonCard>

      <SkeletonCard className="lg:col-span-12">
        <div className="skeleton h-5 w-52" />
        <div className="skeleton mt-2 h-4 w-64 max-w-full" />
        <div className="skeleton mt-4 h-[190px] w-full rounded-[var(--r-md)] sm:h-[210px]" />
      </SkeletonCard>

      <SkeletonCard className="lg:col-span-7">
        <div className="skeleton h-5 w-24" />
        <div className="mt-4 flex flex-col gap-4">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="skeleton h-4 w-14" />
              <div className="skeleton h-6 w-6 rounded-full" />
              <div className="skeleton h-1.5 flex-1" />
              <div className="skeleton h-4 w-14" />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-5">
        <SkeletonCard>
          <div className="skeleton h-5 w-24" />
          <div className="skeleton mx-auto mt-4 h-[110px] w-full max-w-[300px] rounded-[var(--r-md)]" />
          <div className="skeleton mt-3 h-8 w-full" />
        </SkeletonCard>
        <SkeletonCard className="flex-1">
          <div className="skeleton h-5 w-24" />
          <div className="skeleton mt-4 h-11 w-24" />
          <div className="skeleton mt-4 h-1.5 w-full" />
          <div className="mt-5 grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton h-9 w-full" />
            ))}
          </div>
        </SkeletonCard>
      </div>

      <div className="lg:col-span-12">
        <div className="skeleton h-6 w-28" aria-hidden="true" />
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="glass p-4 sm:p-5" aria-hidden="true">
              <div className="skeleton h-7 w-24" />
              <div className="skeleton mt-4 h-6 w-20" />
              <div className="skeleton mt-3 h-3.5 w-full" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ============================ Empty / Error ============================ */

interface ErrorStateProps {
  message: string;
  checking: boolean;
  onRetry: () => void;
}

export function ErrorState({ message, checking, onRetry }: ErrorStateProps) {
  return (
    <div className="glass-panel flex flex-col items-center gap-3 px-6 py-12 text-center lg:col-span-12" role="alert">
      <CloudOff size={32} strokeWidth={1.5} className="text-[var(--muted)]" aria-hidden="true" />
      <h2 className="h2 text-wrap-balance">Не удалось загрузить погоду</h2>
      <p className="text-wrap-pretty max-w-[46ch] text-[15px] text-[var(--muted)]">{message}</p>
      <button type="button" className="btn btn-primary mt-2" onClick={onRetry} disabled={checking}>
        {checking ? <Ring size={18} className="animate-spin" /> : <RefreshCw size={18} strokeWidth={1.5} aria-hidden="true" />}
        {checking ? 'Загружаем…' : 'Повторить'}
      </button>
    </div>
  );
}

/* ============================ Offline / Stale ============================ */

interface OfflineBannerProps {
  hasData: boolean;
  checking: boolean;
  onRetry: () => void;
}

export function OfflineBanner({ hasData, checking, onRetry }: OfflineBannerProps) {
  return (
    <div className="notice animate-rise mt-4 items-start" role="status">
      <WifiOff size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">Нет подключения к интернету</p>
        <p className="caption mt-0.5">
          {hasData
            ? 'Показаны последние сохранённые данные. Они обновятся, когда связь появится.'
            : 'Как только связь появится, прогноз загрузится автоматически.'}
        </p>
      </div>
      <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={onRetry} disabled={checking}>
        {checking ? <Ring size={16} className="animate-spin" /> : null}
        Повторить
      </button>
    </div>
  );
}

interface StaleNoticeProps {
  message: string;
  checking: boolean;
  onRetry: () => void;
}

export function StaleNotice({ message, checking, onRetry }: StaleNoticeProps) {
  return (
    <div className="notice notice-danger animate-rise mt-4 items-start text-[14px]" role="alert">
      <CircleAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <span className="font-medium text-[var(--text)]">Не удалось обновить прогноз.</span>{' '}
        <span className="text-[var(--muted)]">Показаны последние загруженные данные. {message}</span>
      </div>
      <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={onRetry} disabled={checking}>
        Повторить
      </button>
    </div>
  );
}

/* ============================ Footer ============================ */

interface FooterProps {
  updatedAt: number | null;
  fromCache: boolean;
}

function fmtStamp(timestamp: number): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    .format(new Date(timestamp))
    .replace('.', '');
}

export function Footer({ updatedAt, fromCache }: FooterProps) {
  return (
    <footer className="mt-8 flex flex-col items-start justify-between gap-1.5 px-1 sm:flex-row sm:items-center">
      <p className="caption">
        {updatedAt ? `Данные обновлены ${fmtStamp(updatedAt)}${fromCache ? ' · из сохранённого кэша' : ''}` : 'Данные ещё не загружены'}
        {' · '}
        <a
          className="underline decoration-[var(--line)] underline-offset-2 transition-colors hover:text-[var(--text)]"
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
        >
          Open-Meteo
        </a>
      </p>
      <p className="caption">
        {APP_NAME} ·{' '}
        <a
          className="author-link"
          href={AUTHOR_URL}
          target="_blank"
          rel="noreferrer"
          title={`Автор приложения ${AUTHOR_NAME} в Telegram`}
        >
          by {AUTHOR_NAME}
        </a>{' '}
        · данные хранятся на устройстве
      </p>
    </footer>
  );
}
