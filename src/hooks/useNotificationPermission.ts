import { useCallback, useEffect, useState } from 'react';

function isSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Разрешение на системные уведомления + безопасный запрос.
 * Состояние синхронизируется при возврате фокуса на вкладку: пользователь мог
 * изменить настройку в адресной строке браузера.
 */
export function useNotificationPermission() {
  const supported = isSupported();
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    supported ? Notification.permission : 'denied',
  );

  useEffect(() => {
    if (!supported) return undefined;
    const sync = () => setPermission(Notification.permission);
    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [supported]);

  const request = useCallback(async (): Promise<NotificationPermission> => {
    if (!supported) return 'denied';
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      return Notification.permission;
    }
  }, [supported]);

  return { supported, permission, request };
}
