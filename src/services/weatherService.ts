import type { WeatherInfo, WorldCapital } from '../types/map';
import { fetchWithTimeout } from '../utils/http';

const WEATHER_TTL_MS = 5 * 60 * 1000;
const MAX_WEATHER_CACHE_SIZE = 200;

interface CachedWeather {
  data: WeatherInfo;
  expiresAt: number;
}

const weatherCache = new Map<string, CachedWeather>();

function setWeatherCache(key: string, data: WeatherInfo) {
  if (weatherCache.size >= MAX_WEATHER_CACHE_SIZE) {
    const oldest = weatherCache.keys().next().value;
    if (oldest !== undefined) weatherCache.delete(oldest);
  }
  weatherCache.set(key, { data, expiresAt: Date.now() + WEATHER_TTL_MS });
}

function parseOpenMeteoCurrent(cur: Record<string, unknown> | undefined): WeatherInfo | null {
  if (!cur) return null;
  const code = Number(cur.weather_code ?? 2);
  const { labelZh, emoji } = wmoCodeToZh(code);
  return {
    temperature: Math.round(Number(cur.temperature_2m ?? 0)),
    windSpeed: Math.round(Number(cur.wind_speed_10m ?? 0)),
    weatherCode: code,
    labelZh,
    emoji,
    humidity:
      cur.relative_humidity_2m !== undefined
        ? Math.round(Number(cur.relative_humidity_2m))
        : undefined,
    apparentTemperature:
      cur.apparent_temperature !== undefined
        ? Math.round(Number(cur.apparent_temperature))
        : undefined,
  };
}

/**
 * 将 WMO 气象代码映射为中文天气描述与图标
 * @param code WMO 标准天气代码
 */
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

/**
 * 查询单个坐标的实时气象（内置 5 分钟 TTL 缓存，单位：温度 °C、风速 km/h、湿度 %）
 */
export async function fetchWeather(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<WeatherInfo | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
    const res = await fetchWithTimeout(url, 4500, signal);
    if (!res.ok) return null;
    const json = await res.json();
    const data = parseOpenMeteoCurrent(json?.current);
    if (!data) return null;

    setWeatherCache(key, data);
    return data;
  } catch {
    return null;
  }
}

export interface CityWeatherPoint {
  city: WorldCapital;
  weather: WeatherInfo;
}

/**
 * 批量获取多个城市的实时天气：优先命中本地缓存，未命中项合并为单次 Open-Meteo 批量 HTTP 请求
 */
export async function fetchCitiesWeather(
  cities: WorldCapital[],
  signal?: AbortSignal
): Promise<CityWeatherPoint[]> {
  if (cities.length === 0) return [];

  const now = Date.now();
  const resultMap = new Map<string, CityWeatherPoint>();
  const missing: WorldCapital[] = [];

  for (const city of cities) {
    const key = `${city.lat.toFixed(2)},${city.lng.toFixed(2)}`;
    const cached = weatherCache.get(key);
    if (cached && cached.expiresAt > now) {
      resultMap.set(city.id, { city, weather: cached.data });
    } else {
      missing.push(city);
    }
  }

  if (missing.length > 0 && !signal?.aborted) {
    try {
      const lats = missing.map((c) => c.lat.toFixed(4)).join(',');
      const lngs = missing.map((c) => c.lng.toFixed(4)).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
      const res = await fetchWithTimeout(url, 5500, signal);
      if (res.ok) {
        const json = await res.json();
        const items: Array<{ current?: Record<string, unknown> }> = Array.isArray(json)
          ? json
          : [json];

        missing.forEach((city, idx) => {
          const parsed = parseOpenMeteoCurrent(items[idx]?.current);
          if (parsed) {
            const key = `${city.lat.toFixed(2)},${city.lng.toFixed(2)}`;
            setWeatherCache(key, parsed);
            resultMap.set(city.id, { city, weather: parsed });
          }
        });
      }
    } catch {
      // 网络异常时返回已命中的缓存数据，不阻塞地图
    }
  }

  return cities
    .map((c) => resultMap.get(c.id))
    .filter((item): item is CityWeatherPoint => item !== undefined);
}

/**
 * 获取 RainViewer 最新一期实时降水雷达瓦片 URL 模板
 */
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
