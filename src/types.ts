export type ThemeMode = 'auto' | 'light' | 'dark';
export type Density = 'comfy' | 'compact';

export interface City {
  id: string;
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lon: number;
  timezone?: string;
  /** Город определён геолокацией, а не поиском */
  geo?: boolean;
}

export interface Settings {
  theme: ThemeMode;
  density: Density;
  summaryEnabled: boolean;
  /** Время ежедневной сводки в формате HH:mm (локальное время устройства) */
  summaryTime: string;
}

export interface CurrentWeather {
  time: string;
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  is_day: number;
  precipitation: number;
  weather_code: number;
  cloud_cover: number;
  pressure_msl: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  wind_gusts_10m: number;
  visibility: number;
}

export interface HourlyWeather {
  time: string[];
  temperature_2m: number[];
  apparent_temperature: number[];
  precipitation_probability: number[];
  precipitation: number[];
  weather_code: number[];
  wind_speed_10m: number[];
  uv_index: number[];
  is_day: number[];
}

export interface DailyWeather {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  apparent_temperature_max: number[];
  apparent_temperature_min: number[];
  sunrise: string[];
  sunset: string[];
  uv_index_max: number[];
  precipitation_sum: number[];
  precipitation_probability_max: number[];
  wind_speed_10m_max: number[];
}

export interface Forecast {
  latitude: number;
  longitude: number;
  timezone: string;
  timezone_abbreviation: string;
  utc_offset_seconds: number;
  current: CurrentWeather;
  hourly: HourlyWeather;
  daily: DailyWeather;
}

export interface AirQuality {
  time: string;
  european_aqi: number | null;
  us_aqi: number | null;
  pm10: number | null;
  pm2_5: number | null;
  nitrogen_dioxide: number | null;
  ozone: number | null;
  sulphur_dioxide: number | null;
}

export interface AirQualityResponse {
  current: AirQuality;
}

export interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

export interface HourPoint {
  time: string;
  hour: string;
  temp: number;
  feels: number;
  prob: number;
  precip: number;
  code: number;
  wind: number;
  uv: number;
  isDay: boolean;
}

export interface DayPoint {
  date: string;
  code: number;
  max: number;
  min: number;
  sunrise: string;
  sunset: string;
  uvMax: number;
  precipSum: number;
  precipProb: number;
  windMax: number;
}

export interface CachedWeather {
  forecast: Forecast;
  air: AirQualityResponse | null;
  updatedAt: number;
}

export type ClothingTag = 'umbrella' | 'snow' | 'warm' | 'wind' | 'sun';

export interface ClothingAdvice {
  text: string;
  tags: ClothingTag[];
}
