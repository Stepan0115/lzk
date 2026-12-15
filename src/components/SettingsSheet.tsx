import { BellRing, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Density, Settings, ThemeMode } from '../types';
import { Modal, Segmented, Switch } from './ui';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  updatedAt: number | null;
  refreshing: boolean;
  onRefresh: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'auto', label: 'Авто' },
  { value: 'light', label: 'Светлая' },
  { value: 'dark', label: 'Тёмная' },
];

const DENSITY_OPTIONS: Array<{ value: Density; label: string }> = [
  { value: 'comfy', label: 'Комфорт' },
  { value: 'compact', label: 'Компакт' },
];

function fmtUpdatedAt(timestamp: number | null): string {
  if (!timestamp) return 'ещё не обновлялось';
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp));
}

export function SettingsSheet({ open, onClose, settings, onChange, updatedAt, refreshing, onRefresh }: SettingsSheetProps) {
  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    notificationsSupported ? Notification.permission : 'denied',
  );

  useEffect(() => {
    if (open && notificationsSupported) setPermission(Notification.permission);
  }, [open, notificationsSupported]);

  const requestPermission = async () => {
    if (!notificationsSupported) return;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
    } catch {
      /* браузер отклонил запрос — останется статус «по умолчанию» */
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Настройки" subtitle="Тема, плотность, сводка на день и данные">
      <div className="flex flex-col gap-7">
        {/* Оформление */}
        <section aria-label="Оформление">
          <h3 className="overline">Оформление</h3>
          <div className="mt-2 flex flex-col divide-y divide-[var(--line)]">
            <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[15px] font-medium">Тема</div>
                <div className="caption mt-0.5">«Авто» следует настройке устройства</div>
              </div>
              <Segmented label="Тема оформления" value={settings.theme} options={THEME_OPTIONS} onChange={(theme) => onChange({ theme })} />
            </div>
            <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[15px] font-medium">Плотность</div>
                <div className="caption mt-0.5">«Компакт» уменьшает отступы и кнопки на ПК</div>
              </div>
              <Segmented label="Плотность интерфейса" value={settings.density} options={DENSITY_OPTIONS} onChange={(density) => onChange({ density })} />
            </div>
          </div>
        </section>

        {/* Сводка на день */}
        <section aria-label="Сводка на день">
          <h3 className="overline">Сводка на день</h3>
          <div className="mt-2 flex flex-col divide-y divide-[var(--line)]">
            <div className="flex items-center justify-between gap-4 py-3">
              <div>
                <div className="text-[15px] font-medium">Показывать сводку</div>
                <div className="caption mt-0.5">Коротко о погоде и одежде — один раз в день</div>
              </div>
              <Switch label="Показывать ежедневную сводку" checked={settings.summaryEnabled} onChange={(summaryEnabled) => onChange({ summaryEnabled })} />
            </div>

            <div className="flex items-center justify-between gap-4 py-3">
              <div>
                <div className="text-[15px] font-medium">Время сводки</div>
                <div className="caption mt-0.5">По местному времени устройства</div>
              </div>
              <input
                type="time"
                className="field tnum w-[124px] disabled:opacity-45"
                value={settings.summaryTime}
                disabled={!settings.summaryEnabled}
                onChange={(event) => {
                  if (/^\d{2}:\d{2}$/.test(event.target.value)) onChange({ summaryTime: event.target.value });
                }}
                aria-label="Время ежедневной сводки"
              />
            </div>

            <div className="flex flex-col gap-2.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[15px] font-medium">Системные уведомления</div>
                  <div className="caption mt-0.5">Для сводки в выбранное время, когда приложение открыто в фоне</div>
                </div>
                {!notificationsSupported ? (
                  <span className="caption">Не поддерживаются браузером</span>
                ) : permission === 'granted' ? (
                  <span className="chip chip-static h-9 cursor-default hover:bg-[var(--glass)] hover:text-[var(--text)]">
                    <BellRing size={14} strokeWidth={1.5} aria-hidden="true" />
                    Разрешены
                  </span>
                ) : permission === 'default' ? (
                  <button type="button" className="btn btn-secondary" onClick={requestPermission}>
                    <BellRing size={18} strokeWidth={1.5} aria-hidden="true" />
                    Разрешить
                  </button>
                ) : (
                  <span className="caption text-[var(--danger)]">Запрещены в браузере</span>
                )}
              </div>
              {notificationsSupported && permission === 'denied' ? (
                <p className="caption">
                  Уведомления запрещены в настройках браузера. Сводка всё равно появится баннером при открытии приложения после выбранного времени.
                </p>
              ) : null}
              <p className="caption max-w-[62ch]">
                В установленном приложении уведомление сработает, если система не выгрузила его из памяти. Гарантированный push без сервера браузеры не доставляют.
              </p>
            </div>
          </div>
        </section>

        {/* Данные */}
        <section aria-label="Данные и о приложении">
          <h3 className="overline">Данные</h3>
          <div className="mt-2 flex flex-col divide-y divide-[var(--line)]">
            <div className="flex items-center justify-between gap-4 py-3">
              <div>
                <div className="text-[15px] font-medium">Обновлено</div>
                <div className="caption mt-0.5">Автообновление каждые 10 минут, пока приложение открыто</div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={onRefresh} disabled={refreshing}>
                <RefreshCw size={18} strokeWidth={1.5} className={refreshing ? 'animate-spin' : undefined} aria-hidden="true" />
                Обновить
              </button>
            </div>
            <div className="py-3">
              <p className="caption max-w-[62ch]">
                Последний ответ: {fmtUpdatedAt(updatedAt)}. Погода, качество воздуха и поиск городов —{' '}
                <a className="underline decoration-[var(--line)] underline-offset-2 transition-colors hover:text-[var(--text)]" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                  Open-Meteo
                </a>
                . Название города по геолокации — BigDataCloud. Данные хранятся только на этом устройстве.
              </p>
            </div>
          </div>
        </section>

        <p className="caption -mt-2">lzk 1.0 · личный дашборд погоды и одежды</p>
      </div>
    </Modal>
  );
}
