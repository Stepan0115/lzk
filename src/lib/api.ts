import type { AirQualityResponse, City, Forecast, GeoResult } from '../types';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Сервис ответил ошибкой ${response.status}`);
  }
  return (await response.json()) as T;
}

export function getForecast(lat: number, lon: number, signal?: AbortSignal): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'visibility',
    ].join(','),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'uv_index',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'apparent_temperature_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
    ].join(','),
    timezone: 'auto',
    forecast_days: '7',
    wind_speed_unit: 'ms',
  });

  return getJson<Forecast>(`${FORECAST_URL}?${params.toString()}`, signal);
}

export function getAirQuality(lat: number, lon: number, signal?: AbortSignal): Promise<AirQualityResponse> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: [
      'european_aqi',
      'us_aqi',
      'pm10',
      'pm2_5',
      'nitrogen_dioxide',
      'ozone',
      'sulphur_dioxide',
    ].join(','),
    timezone: 'auto',
  });

  return getJson<AirQualityResponse>(`${AIR_URL}?${params.toString()}`, signal);
}

interface GeoResponse {
  results?: GeoResult[];
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<GeoResult[]> {
  const params = new URLSearchParams({
    name: query,
    count: '10',
    language: 'ru',
    format: 'json',
  });
  const data = await getJson<GeoResponse>(`${GEO_URL}?${params.toString()}`, signal);
  return data.results ?? [];
}

export function geoToCity(result: GeoResult): City {
  return {
    id: `city:${result.id}`,
    name: result.name,
    region: result.admin1,
    country: result.country,
    countryCode: result.country_code,
    lat: result.latitude,
    lon: result.longitude,
    timezone: result.timezone,
  };
}

interface ReverseResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
}

/** Обратное геокодирование необязательно: при ошибке вернём null и покажем «Моё местоположение». */
export async function reverseGeocode(lat: number, lon: number): Promise<City | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      localityLanguage: 'ru',
    });
    const response = await fetch(`${REVERSE_URL}?${params.toString()}`, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!response.ok) return null;
    const data = (await response.json()) as ReverseResponse;
    const name = (data.city || data.locality || '').trim();
    if (!name) return null;
    return {
      id: 'geo',
      name,
      region: data.principalSubdivision || undefined,
      country: data.countryName || undefined,
      countryCode: data.countryCode || undefined,
      lat,
      lon,
      geo: true,
    };
  } catch {
    return null;
  }
}
