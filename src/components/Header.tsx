import { ChevronDown, MapPin, Moon, RefreshCw, SlidersHorizontal, Sun } from 'lucide-react';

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
    <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="wordmark text-[30px]">lzk</div>
          <div className="brand-sub">погода и одежда</div>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          {themeButton}
          {settingsButton}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-secondary min-w-0 flex-1 justify-start gap-2 px-3 sm:flex-none sm:min-w-[180px]"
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
        <div className="hidden items-center gap-2 lg:flex">
          {themeButton}
          {settingsButton}
        </div>
      </div>
    </header>
  );
}
