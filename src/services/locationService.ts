import type { UserLocation } from '../types/map';
import { fetchJsonWithTimeout } from '../utils/http';

function getBrowserGps(timeoutMs = 3500): Promise<UserLocation | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs + 200);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer);
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          source: 'gps',
        });
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 60_000,
      }
    );
  });
}

/**
 * 获取用户当前地理位置：优先浏览器 GPS（3.5s 超时），失败后依次降级至 geojs / ipwho IP 定位
 */
export async function getUserLocation(): Promise<UserLocation | null> {
  // 1. 优先尝试浏览器/系统 GPS，3.5s 超时自动降级
  const gps = await getBrowserGps(3500);
  if (gps) return gps;

  // 2. 降级源 1：get.geojs.io
  const geojs = await fetchJsonWithTimeout<Record<string, unknown>>(
    'https://get.geojs.io/v1/ip/geo.json',
    4000
  );
  if (geojs && geojs.latitude && geojs.longitude) {
    const lat = Number(geojs.latitude);
    const lng = Number(geojs.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return {
        lat,
        lng,
        source: 'ip',
        city: typeof geojs.city === 'string' ? geojs.city : undefined,
        country: typeof geojs.country === 'string' ? geojs.country : undefined,
      };
    }
  }

  // 3. 降级源 2：ipwho.is
  const ipwho = await fetchJsonWithTimeout<Record<string, unknown>>(
    'https://ipwho.is/',
    4000
  );
  if (ipwho && ipwho.success !== false && typeof ipwho.latitude === 'number' && typeof ipwho.longitude === 'number') {
    return {
      lat: ipwho.latitude,
      lng: ipwho.longitude,
      source: 'ip',
      city: typeof ipwho.city === 'string' ? ipwho.city : undefined,
      country: typeof ipwho.country === 'string' ? ipwho.country : undefined,
    };
  }

  return null;
}
