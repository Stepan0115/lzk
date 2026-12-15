import { ChevronDown, MapPin, Moon, RefreshCw, SlidersHorizontal, Sun } from 'lucide-react';
import { AUTHOR_NAME, AUTHOR_URL } from '../lib/brand';

interface HeaderProps {
  cityName: string;
  resolvedTheme: 'light' | 'dark';
  refreshing: boolean;
  onOpenCities: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
}

export function Header({
  cityName,
  resolvedTheme,
  refreshing,
  onOpenCities,
  onOpenSettings,
  onToggleTheme,
  onRefresh,
}: HeaderProps) {
  const themeLabel = resolvedTheme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';

  const themeButton = (
    <button type="button" className="icon-btn" onClick={onToggleTheme} aria-label={themeLabel} title={themeLabel}>
      {resolvedTheme === 'dark' ? (
        <Sun size={20} strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Moon size={20} strokeWidth={1.5} aria-hidden="true" />
      )}
    </button>
  );

  const settingsButton = (
    <button type="button" className="icon-btn" onClick={onOpenSettings} aria-label="Настройки" title="Настройки">
      <SlidersHorizontal size={20} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );

  return (
    <header className="mobile-topbar lg:static lg:z-auto lg:mx-0 lg:flex lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:border-0 lg:bg-none lg:p-0 lg:backdrop-blur-none">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="wordmark truncate text-[24px] min-[380px]:text-[27px] sm:text-[32px]">
            Step11kk <span className="font-semibold text-[var(--muted)]">Weather</span>
          </h1>
          <div className="brand-sub">
            погода и одежда ·{' '}
            <a
              className="author-link"
              href={AUTHOR_URL}
              target="_blank"
              rel="noreferrer"
              title={`Автор приложения ${AUTHOR_NAME} в Telegram`}
            >
              by {AUTHOR_NAME}
            </a>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 lg:hidden">{themeButton}</div>
      </div>

      <div className="hidden items-center gap-2 lg:flex">
        <button
          type="button"
          className="btn btn-secondary min-w-[180px] justify-start gap-2 px-3"
          onClick={onOpenCities}
          aria-label={`Выбрать город, сейчас ${cityName}`}
        >
          <MapPin size={18} strokeWidth={1.5} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="truncate">{cityName}</span>
          <ChevronDown size={16} strokeWidth={1.5} className="ml-auto shrink-0 text-muted" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Обновить данные"
          title="Обновить данные"
        >
          <RefreshCw size={18} strokeWidth={1.5} className={refreshing ? 'animate-spin' : undefined} aria-hidden="true" />
        </button>
        {themeButton}
        {settingsButton}
      </div>
    </header>
  );
}
