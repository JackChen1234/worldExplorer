import type { WeatherInfo, WorldCapital } from '../types/map';
import { fetchWithTimeout } from '../utils/http';

const WEATHER_TTL_MS = 5 * 60 * 1000;

interface CachedWeather {
  data: WeatherInfo;
  expiresAt: number;
}

const weatherCache = new Map<string, CachedWeather>();

export function wmoCodeToZh(code: number): { labelZh: string; emoji: string } {
  if (code === 0) return { labelZh: '晴朗', emoji: '☀️' };
  if (code === 1 || code === 2) return { labelZh: '少云', emoji: '🌤️' };
  if (code === 3) return { labelZh: '阴天', emoji: '☁️' };
  if (code === 45 || code === 48) return { labelZh: '雾', emoji: '🌫️' };
  if (code >= 51 && code <= 57) return { labelZh: '毛毛雨', emoji: '🌦️' };
  if (code >= 61 && code <= 67) return { labelZh: '降雨', emoji: '🌧️' };
  if (code >= 71 && code <= 77) return { labelZh: '降雪', emoji: '❄️' };
  if (code >= 80 && code <= 82) return { labelZh: '阵雨', emoji: '🌦️' };
  if (code >= 85 && code <= 86) return { labelZh: '阵雪', emoji: '🌨️' };
  if (code >= 95) return { labelZh: '雷暴', emoji: '⛈️' };
  return { labelZh: '多云', emoji: '⛅' };
}

export async function fetchWeather(lat: number, lng: number): Promise<WeatherInfo | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
    const res = await fetchWithTimeout(url, 4500);
    if (!res.ok) return null;
    const json = await res.json();
    const cur = json?.current;
    if (!cur) return null;

    const code = Number(cur.weather_code ?? 2);
    const { labelZh, emoji } = wmoCodeToZh(code);
    const data: WeatherInfo = {
      temperature: Math.round(Number(cur.temperature_2m ?? 0)),
      windSpeed: Math.round(Number(cur.wind_speed_10m ?? 0)),
      weatherCode: code,
      labelZh,
      emoji,
      humidity: cur.relative_humidity_2m !== undefined ? Math.round(Number(cur.relative_humidity_2m)) : undefined,
      apparentTemperature:
        cur.apparent_temperature !== undefined ? Math.round(Number(cur.apparent_temperature)) : undefined,
    };

    weatherCache.set(key, { data, expiresAt: Date.now() + WEATHER_TTL_MS });
    return data;
  } catch {
    return null;
  }
}

export interface CityWeatherPoint {
  city: WorldCapital;
  weather: WeatherInfo;
}

export async function fetchCitiesWeather(
  cities: WorldCapital[]
): Promise<CityWeatherPoint[]> {
  const results = await Promise.all(
    cities.map(async (city) => {
      const weather = await fetchWeather(city.lat, city.lng);
      return weather ? { city, weather } : null;
    })
  );
  return results.filter((item): item is CityWeatherPoint => item !== null);
}

export async function fetchRainViewerRadarTileUrl(): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(
      'https://api.rainviewer.com/public/weather-maps.json',
      4500
    );
    if (!res.ok) return null;
    const json = await res.json();
    const past: Array<{ path: string }> = json?.radar?.past ?? [];
    if (!past.length) return null;
    const latest = past[past.length - 1];
    const host = json?.host || 'https://tilecache.rainviewer.com';
    return `${host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
  } catch {
    return null;
  }
}
