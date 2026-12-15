import { useCallback, useEffect, useRef, useState } from 'react';
import type { AirQualityResponse, City, Forecast } from '../types';
import { getAirQuality, getForecast } from '../lib/api';
import { readWeatherCache, writeWeatherCache } from '../lib/storage';

const AUTO_REFRESH_MS = 10 * 60 * 1000;

export interface WeatherState {
  forecast: Forecast | null;
  air: AirQualityResponse | null;
  /** Первичная загрузка без кэша */
  loading: boolean;
  /** Фоновое обновление, когда данные уже на экране */
  refreshing: boolean;
  error: string | null;
  /** Момент успешного ответа (мс) */
  updatedAt: number | null;
  /** Данные взяты из локального кэша, а не из сети в этой сессии */
  fromCache: boolean;
}

function errorMessage(error: unknown): string {
  if (error instanceof TypeError) return 'Нет связи с сервисом погоды. Проверьте подключение к интернету.';
  if (error instanceof Error) return `Не удалось загрузить погоду. ${error.message}.`;
  return 'Не удалось загрузить погоду.';
}

function getInitialState(city: City): WeatherState {
  const cached = readWeatherCache(city.lat, city.lon);
  return {
    forecast: cached?.forecast ?? null,
    air: cached?.air ?? null,
    loading: !cached,
    refreshing: false,
    error: null,
    updatedAt: cached?.updatedAt ?? null,
    fromCache: Boolean(cached),
  };
}

export function useWeather(city: City) {
  const [state, setState] = useState<WeatherState>(() => getInitialState(city));
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const { lat, lon } = city;

  const load = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setState((prev) => ({
      ...prev,
      loading: !prev.forecast,
      refreshing: Boolean(prev.forecast),
      error: null,
    }));

    try {
      const [forecast, air] = await Promise.all([
        getForecast(lat, lon, controller.signal),
        getAirQuality(lat, lon, controller.signal).catch(() => null),
      ]);
      if (controller.signal.aborted || requestId !== requestIdRef.current) return;

      const updatedAt = Date.now();
      setState({
        forecast,
        air,
        loading: false,
        refreshing: false,
        error: null,
        updatedAt,
        fromCache: false,
      });
      writeWeatherCache(lat, lon, { forecast, air, updatedAt });
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestIdRef.current) return;
      setState((prev) => ({
        ...prev,
        loading: false,
        refreshing: false,
        error: errorMessage(error),
      }));
    }
  }, [lat, lon]);

  useEffect(() => {
    setState(getInitialState({ ...city, lat, lon }));
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) void load();
    }, AUTO_REFRESH_MS);

    return () => {
      window.clearInterval(timer);
      controllerRef.current?.abort();
      requestIdRef.current += 1;
    };
    // Перезапуск только при смене города/координат
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lon, load]);

  const refresh = useCallback(() => {
    void load();
  }, [load]);

  return { ...state, refresh };
}
