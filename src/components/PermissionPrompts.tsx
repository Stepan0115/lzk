import { BellRing, CircleAlert, LocateFixed, X } from 'lucide-react';
import { useState } from 'react';
import type { City } from '../types';
import { locateCity, queryGeolocationPermission } from '../hooks/useGeolocation';
import { Ring } from './ui';

interface GeoPromptCardProps {
  /** Город определён — добавляем его в список и выбираем. */
  onCityFound: (city: City) => void;
  /** Пользователь хочет выбрать город вручную — открываем шит городов. */
  onManual: () => void;
  /** Скрыть предложение без выбора города. */
  onDismiss: () => void;
}

/**
 * Мягкое предложение геолокации при первом запуске.
 * Системный запрос браузера вызывается только после нажатия «Разрешить».
 */
export function GeoPromptCard({ onCityFound, onManual, onDismiss }: GeoPromptCardProps) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  const handleAllow = async () => {
    setLocating(true);
    setError(null);
    try {
      const city = await locateCity();
      onCityFound(city);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось определить местоположение. Попробуйте ещё раз.');
      const state = await queryGeolocationPermission();
      if (state === 'denied') setBlocked(true);
    } finally {
      setLocating(false);
    }
  };

  return (
    <section className="glass-strong animate-rise mt-4 min-w-0 p-4 sm:p-5" aria-label="Предложение включить геолокацию">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
          <LocateFixed size={20} strokeWidth={1.5} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="overline">Геолокация</div>
          <h2 className="mt-0.5 text-[17px] font-semibold leading-snug tracking-[-0.01em]">Показать погоду для вашего местоположения?</h2>
          <p className="caption mt-1 max-w-[62ch]">
            Разрешите доступ к геолокации — определим ваш город и сразу откроем для него прогноз. Это необязательно: город можно выбрать вручную.
          </p>
        </div>
        <button type="button" className="icon-btn icon-btn-plain -mr-2 -mt-2 shrink-0" onClick={onDismiss} aria-label="Скрыть предложение">
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {error ? (
        <div className="notice notice-danger mt-3 text-[14px]" role="alert">
          <CircleAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="mt-3 flex flex-col gap-2 min-[430px]:flex-row">
        {!blocked ? (
          <button type="button" className="btn btn-primary w-full min-[430px]:w-auto" onClick={handleAllow} disabled={locating}>
            {locating ? <Ring size={18} className="animate-spin" /> : <LocateFixed size={18} strokeWidth={1.5} aria-hidden="true" />}
            {locating ? 'Определяем…' : 'Разрешить'}
          </button>
        ) : null}
        <button type="button" className="btn btn-secondary w-full min-[430px]:w-auto" onClick={onManual} disabled={locating}>
          Выбрать город вручную
        </button>
      </div>

      <p className="caption mt-2.5 text-[12.5px]">Системный запрос покажет браузер — доступ можно не давать.</p>
    </section>
  );
}

interface NotifyPromptCardProps {
  /** Вызывает системный запрос уведомлений; карточка закрывается в любом случае. */
  onAllow: () => Promise<unknown>;
  /** «Не сейчас» или крестик. */
  onDone: () => void;
}

/**
 * Мягкое предложение уведомлений после выбора города.
 * Системный запрос вызывается только после нажатия «Разрешить».
 */
export function NotifyPromptCard({ onAllow, onDone }: NotifyPromptCardProps) {
  const [requesting, setRequesting] = useState(false);

  const handleAllow = async () => {
    setRequesting(true);
    try {
      await onAllow();
    } finally {
      onDone();
    }
  };

  return (
    <section className="glass-strong animate-rise mt-4 min-w-0 p-4 sm:p-5" aria-label="Предложение включить уведомления">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
          <BellRing size={20} strokeWidth={1.5} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="overline">Уведомления</div>
          <h2 className="mt-0.5 text-[17px] font-semibold leading-snug tracking-[-0.01em]">Включить уведомления о погоде?</h2>
          <p className="caption mt-1 max-w-[62ch]">
            Раз в день в выбранное время пришлём короткую сводку: погода и что надеть. Время сводки можно изменить в настройках.
          </p>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn-plain -mr-2 -mt-2 shrink-0"
          onClick={onDone}
          disabled={requesting}
          aria-label="Скрыть предложение"
        >
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2 min-[430px]:flex-row">
        <button type="button" className="btn btn-primary w-full min-[430px]:w-auto" onClick={handleAllow} disabled={requesting}>
          {requesting ? <Ring size={18} className="animate-spin" /> : <BellRing size={18} strokeWidth={1.5} aria-hidden="true" />}
          Разрешить
        </button>
        <button type="button" className="btn btn-secondary w-full min-[430px]:w-auto" onClick={onDone} disabled={requesting}>
          Не сейчас
        </button>
      </div>

      <p className="caption mt-2.5 text-[12.5px]">
        Системный запрос покажет браузер. Уведомления приходят, пока приложение открыто или установлено на телефоне.
      </p>
    </section>
  );
}
