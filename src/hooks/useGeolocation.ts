import type { City } from '../types';
import { reverseGeocode } from '../lib/api';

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

/**
 * Определяет город по геолокации: координаты + обратное геокодирование.
 * Если обратное геокодирование не ответило — вернёт «Моё местоположение».
 * Используется и в шите городов, и в карточке-предложении при первом запуске.
 */
export async function locateCity(): Promise<City> {
  const coords = await locate();
  const resolved = await reverseGeocode(coords.lat, coords.lon);
  if (resolved) {
    return { ...resolved, id: 'geo', geo: true, lat: coords.lat, lon: coords.lon };
  }
  return { id: 'geo', name: 'Моё местоположение', lat: coords.lat, lon: coords.lon, geo: true };
}

/**
 * Текущее состояние разрешения на геолокацию (Permissions API).
 * null — браузер не умеет отвечать на этот запрос; тогда считаем, что разрешение ещё не выдано.
 */
export async function queryGeolocationPermission(): Promise<PermissionState | null> {
  try {
    if (!navigator.permissions?.query) return null;
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state;
  } catch {
    return null;
  }
}
