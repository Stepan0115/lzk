import { ChevronDown, MapPin, RefreshCw, SlidersHorizontal } from 'lucide-react';

interface MobileDockProps {
  cityName: string;
  refreshing: boolean;
  onOpenCities: () => void;
  onOpenSettings: () => void;
  onRefresh: () => void;
}

/** Нижняя панель действий для телефона: город, обновление и настройки под большой палец. */
export function MobileDock({ cityName, refreshing, onOpenCities, onOpenSettings, onRefresh }: MobileDockProps) {
  return (
    <nav className="mobile-dock lg:hidden" aria-label="Быстрые действия">
      <div className="mx-auto flex w-full max-w-[560px] items-center gap-2">
        <button
          type="button"
          className="dock-city btn btn-secondary min-w-0 flex-1 justify-start gap-2"
          onClick={onOpenCities}
          aria-label={`Выбрать город, сейчас ${cityName}`}
        >
          <MapPin size={18} strokeWidth={1.5} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-left">{cityName}</span>
          <ChevronDown size={16} strokeWidth={1.5} className="shrink-0 text-muted" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="dock-btn icon-btn"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Обновить данные"
          title="Обновить данные"
        >
          <RefreshCw size={20} strokeWidth={1.5} className={refreshing ? 'animate-spin' : undefined} aria-hidden="true" />
        </button>

        <button type="button" className="dock-btn icon-btn" onClick={onOpenSettings} aria-label="Настройки" title="Настройки">
          <SlidersHorizontal size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
