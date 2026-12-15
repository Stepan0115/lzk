export interface Coords {
  lat: number;
  lon: number;
}

/** Запрос текущих координат с понятными русскими ошибками */
export function locate(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Браузер не поддерживает геолокацию. Найдите город поиском.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error('Доступ к геолокации запрещён. Разрешите его в настройках браузера или найдите город поиском.'));
        } else if (error.code === error.TIMEOUT) {
          reject(new Error('Геолокация не ответила вовремя. Попробуйте ещё раз.'));
        } else {
          reject(new Error('Не удалось определить местоположение. Попробуйте ещё раз.'));
        }
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  });
}
