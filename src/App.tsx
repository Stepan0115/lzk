import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AirQualityCard } from './components/AirQualityCard';
import { CitySheet } from './components/CitySheet';
import { ClothingCard } from './components/ClothingCard';
import { CurrentWeather } from './components/CurrentWeather';
import { DailyForecast } from './components/DailyForecast';
import { DetailsGrid } from './components/DetailsGrid';
import { Header } from './components/Header';
import { HourlyChart } from './components/HourlyChart';
import { SettingsSheet } from './components/SettingsSheet';
import { DashboardSkeleton, ErrorState, Footer, OfflineBanner, StaleNotice } from './components/states';
import { SummaryBanner } from './components/SummaryBanner';
import { SunCard } from './components/SunCard';
import { useDailySummary } from './hooks/useDailySummary';
import { useOnline } from './hooks/useOnline';
import { useStoredState } from './hooks/useStoredState';
import { useTheme } from './hooks/useTheme';
import { useWeather } from './hooks/useWeather';
import { capitalize, fmtDayLong } from './lib/format';
import { DEFAULT_CITY, STORAGE, loadJSON, normalizeSettings } from './lib/storage';
import type { City, Settings } from './types';

function isCity(value: unknown): value is City {
  if (!value || typeof value !== 'object') return false;
  const city = value as Partial<City>;
  return (
    typeof city.id === 'string' &&
    typeof city.name === 'string' &&
    typeof city.lat === 'number' &&
    Number.isFinite(city.lat) &&
    typeof city.lon === 'number' &&
    Number.isFinite(city.lon)
  );
}

function initialCities(): City[] {
  const raw = loadJSON<unknown>(STORAGE.cities, null);
  if (Array.isArray(raw)) {
    const valid = raw.filter(isCity);
    if (valid.length > 0) return valid;
  }
  return [DEFAULT_CITY];
}

function initialSettings(): Settings {
  return normalizeSettings(loadJSON<Partial<Settings> | null>(STORAGE.settings, null));
}

export default function App() {
  const [cities, setCities] = useStoredState<City[]>(STORAGE.cities, initialCities);
  const [selectedId, setSelectedId] = useStoredState<string>(STORAGE.selected, DEFAULT_CITY.id);
  const [rawSettings, setRawSettings] = useStoredState<Settings>(STORAGE.settings, initialSettings);

  const [citiesOpen, setCitiesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const settings = useMemo(() => normalizeSettings(rawSettings), [rawSettings]);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setRawSettings((prev) => normalizeSettings({ ...normalizeSettings(prev), ...patch }));
    },
    [setRawSettings],
  );

  const selected = useMemo<City>(() => {
    const byId = cities.find((city) => city.id === selectedId);
    if (byId) return byId;
    const first = cities[0];
    if (first) return first;
    return DEFAULT_CITY;
  }, [cities, selectedId]);

  const resolvedTheme = useTheme(settings.theme, settings.density);
  const online = useOnline();
  const { forecast, air, loading, refreshing, error, updatedAt, fromCache, refresh } = useWeather(selected);
  const summary = useDailySummary({ forecast, settings, cityId: selected.id });

  // Если связь пропала и вернулась — сами обновляем прогноз
  const wasOffline = useRef(false);
  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      refresh();
    }
  }, [online, refresh]);

  const openCities = useCallback(() => setCitiesOpen(true), []);
  const closeCities = useCallback(() => setCitiesOpen(false), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const handleSelectCity = useCallback(
    (id: string) => {
      setSelectedId(id);
    },
    [setSelectedId],
  );

  const handleAddCity = useCallback(
    (city: City) => {
      setCities((prev) => {
        const exists = prev.some((item) => item.id === city.id);
        if (exists) return prev.map((item) => (item.id === city.id ? { ...city } : item));
        return [...prev, city];
      });
      setSelectedId(city.id);
    },
    [setCities, setSelectedId],
  );

  const handleRemoveCity = useCallback(
    (id: string) => {
      const next = cities.filter((city) => city.id !== id);
      if (next.length === 0) {
        setCities([DEFAULT_CITY]);
        setSelectedId(DEFAULT_CITY.id);
        return;
      }
      setCities(next);
      if (selected.id === id) setSelectedId(next[0].id);
    },
    [cities, selected.id, setCities, setSelectedId],
  );

  const handleToggleTheme = useCallback(() => {
    updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  }, [resolvedTheme, updateSettings]);

  const hasForecast = Boolean(forecast);
  const busy = loading || refreshing;

  return (
    <div className="relative min-h-dvh">
      <div className="app-bg" aria-hidden="true" />

      <div className="mx-auto w-full max-w-[1120px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-10">
        <Header
          cityName={selected.name}
          resolvedTheme={resolvedTheme}
          refreshing={refreshing}
          onOpenCities={openCities}
          onOpenSettings={openSettings}
          onToggleTheme={handleToggleTheme}
          onRefresh={refresh}
        />

        {!online ? <OfflineBanner hasData={hasForecast} checking={busy} onRetry={refresh} /> : null}
        {online && error && forecast ? <StaleNotice message={error} checking={refreshing} onRetry={refresh} /> : null}

        {summary.text && forecast ? (
          <SummaryBanner
            text={summary.text}
            cityName={selected.name}
            dateLabel={capitalize(fmtDayLong(forecast.daily.time[0] ?? ''))}
            onDismiss={summary.dismiss}
          />
        ) : null}

        <main className="mt-6 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12" aria-busy={loading}>
          {forecast ? (
            <>
              <CurrentWeather forecast={forecast} className="lg:col-span-7" />
              <ClothingCard forecast={forecast} className="lg:col-span-5" />
              <HourlyChart forecast={forecast} className="lg:col-span-12" />
              <DailyForecast forecast={forecast} className="lg:col-span-7" />
              <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-5">
                <SunCard forecast={forecast} />
                <AirQualityCard air={air} />
              </div>
              <DetailsGrid forecast={forecast} className="lg:col-span-12" />
            </>
          ) : loading || !error ? (
            <DashboardSkeleton />
          ) : (
            <ErrorState message={error} checking={busy} onRetry={refresh} />
          )}
        </main>

        <Footer updatedAt={updatedAt} fromCache={fromCache} />
      </div>

      <CitySheet
        open={citiesOpen}
        onClose={closeCities}
        cities={cities}
        selectedId={selected.id}
        onSelect={handleSelectCity}
        onAdd={handleAddCity}
        onRemove={handleRemoveCity}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={closeSettings}
        settings={settings}
        onChange={updateSettings}
        updatedAt={updatedAt}
        refreshing={refreshing}
        onRefresh={refresh}
      />
    </div>
  );
}
