import { useEffect, useState } from 'react';
import type { Forecast, Settings } from '../types';
import { localDateKey } from '../lib/format';
import { STORAGE } from '../lib/storage';
import { buildDailySummary } from '../lib/summary';
import { APP_NAME } from '../lib/brand';

interface Options {
  forecast: Forecast | null;
  settings: Settings;
  cityId: string;
}

/**
 * Ежедневная сводка:
 *  - при открытии приложения после выбранного времени, если сегодня ещё не показывалась;
 *  - если приложение открыто в выбранное время — баннер появится сам (проверка раз в минуту).
 * Дополнительно отправляет системное уведомление, если оно разрешено и вкладка не на экране.
 */
export function useDailySummary({ forecast, settings, cityId }: Options) {
  const [text, setText] = useState<string | null>(null);

  // При смене города уже показанный баннер относился к другому прогнозу — скрываем
  useEffect(() => {
    setText(null);
  }, [cityId]);

  useEffect(() => {
    if (!forecast || !settings.summaryEnabled) {
      setText(null);
      return undefined;
    }

    const check = () => {
      const now = new Date();
      const [hours, minutes] = settings.summaryTime.split(':').map(Number);
      const targetMinutes = (Number.isFinite(hours) ? hours : 7) * 60 + (Number.isFinite(minutes) ? minutes : 30);
      if (now.getHours() * 60 + now.getMinutes() < targetMinutes) return;

      const flagKey = `${STORAGE.summaryPrefix}${localDateKey(now)}`;
      try {
        if (localStorage.getItem(flagKey) === '1') return;
        localStorage.setItem(flagKey, '1');
      } catch {
        /* без хранилища покажем один раз за сессию */
      }

      const summary = buildDailySummary(forecast!);
      setText(summary);

      try {
        if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
          new Notification(`${APP_NAME} · сводка на день`, {
            body: summary,
            tag: 'step11kk-weather-daily',
            icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
          });
        }
      } catch {
        /* системные уведомления недоступны — остаётся баннер в приложении */
      }
    };

    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, [forecast, settings.summaryEnabled, settings.summaryTime]);

  return {
    text,
    dismiss: () => setText(null),
  };
}
