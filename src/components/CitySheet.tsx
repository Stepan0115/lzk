import { Check, CircleAlert, Inbox, LocateFixed, MapPin, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { City, GeoResult } from '../types';
import { geoToCity, reverseGeocode, searchCities } from '../lib/api';
import { locate } from '../hooks/useGeolocation';
import { cn, Modal, Ring } from './ui';

interface CitySheetProps {
  open: boolean;
  onClose: () => void;
  cities: City[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAdd: (city: City) => void;
  onRemove: (id: string) => void;
}

function citySubtitle(city: City): string {
  if (city.geo) return 'Определено по геолокации';
  const parts = [city.region && city.region !== city.name ? city.region : undefined, city.country].filter(Boolean);
  return parts.join(', ') || 'Координаты сохранены';
}

function resultSubtitle(result: GeoResult): string {
  const parts = [result.admin1 && result.admin1 !== result.name ? result.admin1 : undefined, result.country].filter(Boolean);
  return parts.join(', ') || 'Координаты Open-Meteo';
}

export function CitySheet({ open, onClose, cities, selectedId, onSelect, onAdd, onRemove }: CitySheetProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const trimmed = query.trim();
  const isSearching = trimmed.length >= 2;

  // Сброс состояния при закрытии шита
  useEffect(() => {
    if (open) return;
    setQuery('');
    setResults([]);
    setSearching(false);
    setSearchError(null);
    setGeoError(null);
    setLocating(false);
  }, [open]);

  // Поиск городов с задержкой 350 мс
  useEffect(() => {
    if (!open) return undefined;
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return undefined;
    }

    const controller = new AbortController();
    setSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const found = await searchCities(trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setResults(found);
        setSearching(false);
      } catch {
        if (controller.signal.aborted) return;
        setResults([]);
        setSearching(false);
        setSearchError('Не удалось выполнить поиск. Проверьте подключение к интернету и попробуйте ещё раз.');
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, open]);

  const savedIds = useMemo(() => new Set(cities.map((city) => city.id)), [cities]);

  const handleLocate = async () => {
    setLocating(true);
    setGeoError(null);
    try {
      const coords = await locate();
      const resolved = await reverseGeocode(coords.lat, coords.lon);
      const city: City = resolved
        ? { ...resolved, id: 'geo', geo: true, lat: coords.lat, lon: coords.lon }
        : { id: 'geo', name: 'Моё местоположение', lat: coords.lat, lon: coords.lon, geo: true };
      onAdd(city);
      onClose();
    } catch (error) {
      setGeoError(error instanceof Error ? error.message : 'Не удалось определить местоположение.');
    } finally {
      setLocating(false);
    }
  };

  const pickResult = (result: GeoResult) => {
    onAdd(geoToCity(result));
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Города" subtitle="Выберите город, найдите новый или определите своё местоположение">
      <div className="flex flex-col gap-4">
        {/* Поиск */}
        <div>
          <div className="field-wrap">
            <Search size={18} strokeWidth={1.5} className="field-icon" aria-hidden="true" />
            <input
              type="search"
              data-autofocus
              className="field has-icon pr-10"
              placeholder="Например, Санкт-Петербург или Tokyo"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Поиск города"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query ? (
              <button
                type="button"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
                onClick={() => setQuery('')}
                aria-label="Очистить поиск"
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {trimmed.length === 1 ? <p className="caption mt-1.5">Введите минимум две буквы.</p> : null}
        </div>

        {/* Геолокация */}
        <div>
          <button type="button" className="btn btn-secondary w-full justify-center" onClick={handleLocate} disabled={locating}>
            {locating ? (
              <Ring size={18} className="animate-spin" />
            ) : (
              <LocateFixed size={18} strokeWidth={1.5} aria-hidden="true" />
            )}
            {locating ? 'Определяем местоположение…' : 'Определить моё местоположение'}
          </button>
          {geoError ? (
            <div className="notice notice-danger mt-2 text-[14px]" role="alert">
              <CircleAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{geoError}</span>
            </div>
          ) : null}
        </div>

        {/* Результаты поиска */}
        {isSearching ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="overline">Результаты поиска</h3>
              {searching ? <span className="caption">Ищем…</span> : null}
            </div>

            {searchError ? (
              <div className="notice notice-danger mt-2 text-[14px]" role="alert">
                <CircleAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{searchError}</span>
              </div>
            ) : null}

            {!searching && !searchError && results.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <Inbox size={32} strokeWidth={1.5} className="text-[var(--muted)]" aria-hidden="true" />
                <p className="text-[15px] font-medium">Ничего не найдено</p>
                <p className="caption max-w-[38ch]">Проверьте написание или попробуйте другое название — например, на английском.</p>
              </div>
            ) : null}

            {results.length > 0 ? (
              <ul className="mt-1" aria-label="Найденные города">
                {results.map((result) => {
                  const saved = savedIds.has(`city:${result.id}`);
                  return (
                    <li key={result.id}>
                      <button
                        type="button"
                        className="flex min-h-11 w-full items-center gap-3 rounded-[var(--r-xs)] px-2 py-2 text-left transition-colors hover:bg-[var(--accent-soft)]"
                        onClick={() => pickResult(result)}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
                          <MapPin size={16} strokeWidth={1.5} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-medium leading-tight">{result.name}</span>
                          <span className="caption block truncate">{resultSubtitle(result)}</span>
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)]" aria-hidden="true">
                          {saved ? <Check size={18} strokeWidth={1.5} /> : <Plus size={18} strokeWidth={1.5} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        ) : (
          /* Сохранённые города */
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="overline">Сохранённые города</h3>
              <span className="caption tnum">{cities.length}</span>
            </div>

            {cities.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <MapPin size={32} strokeWidth={1.5} className="text-[var(--muted)]" aria-hidden="true" />
                <p className="text-[15px] font-medium">Список пока пуст</p>
                <p className="caption max-w-[38ch]">Найдите город в поиске выше или определите местоположение — он появится здесь.</p>
              </div>
            ) : (
              <ul className="mt-1" aria-label="Сохранённые города">
                {cities.map((city) => {
                  const active = city.id === selectedId;
                  return (
                    <li key={city.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        className={cn(
                          'flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[var(--r-xs)] px-2 py-2 text-left transition-colors hover:bg-[var(--accent-soft)]',
                          active && 'bg-[var(--accent-soft)]',
                        )}
                        onClick={() => {
                          onSelect(city.id);
                          onClose();
                        }}
                        aria-current={active ? 'true' : undefined}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)]" aria-hidden="true">
                          <MapPin size={16} strokeWidth={1.5} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-medium leading-tight">{city.name}</span>
                          <span className="caption block truncate">{citySubtitle(city)}</span>
                        </span>
                        {active ? <Check size={18} strokeWidth={1.5} className="shrink-0" aria-label="Выбранный город" /> : null}
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-plain hover:text-[var(--danger)]"
                        onClick={() => onRemove(city.id)}
                        aria-label={`Удалить ${city.name} из сохранённых`}
                        title="Удалить из сохранённых"
                      >
                        <Trash2 size={18} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
