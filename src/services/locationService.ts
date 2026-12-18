import type { UserLocation } from '../types/map';
import { fetchJsonWithTimeout } from '../utils/http';

const GPS_TIMEOUT_MS = 3500;
const GPS_PRIORITY_WINDOW_MS = 1500;

function getBrowserGps(timeoutMs = GPS_TIMEOUT_MS): Promise<UserLocation | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (loc: UserLocation | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      resolve(loc);
    };

    const hardTimer = setTimeout(() => finish(null), timeoutMs + 200);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        finish({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          source: 'gps',
        });
      },
      () => finish(null),
      {
        // 关闭高精度冷启动等待，桌面端与 Web 端优先快速返回系统定位
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 60_000,
      }
    );
  });
}

async function getIpLocation(): Promise<UserLocation | null> {
  // 降级源 1：get.geojs.io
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

  // 降级源 2：ipwho.is
  const ipwho = await fetchJsonWithTimeout<Record<string, unknown>>(
    'https://ipwho.is/',
    4000
  );
  if (
    ipwho &&
    ipwho.success !== false &&
    typeof ipwho.latitude === 'number' &&
    typeof ipwho.longitude === 'number'
  ) {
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

/**
 * 获取用户当前地理位置：并发发起浏览器 GPS 与 IP 定位。
 * 给予 GPS 1.5s 优先窗口；若超时未返回则立即使用已就绪的 IP 定位，避免串行等待 5~7s。
 */
export async function getUserLocation(): Promise<UserLocation | null> {
  const gpsPromise = getBrowserGps(GPS_TIMEOUT_MS);
  const ipPromise = getIpLocation();

  const quickGps = await Promise.race([
    gpsPromise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), GPS_PRIORITY_WINDOW_MS)),
  ]);
  if (quickGps) return quickGps;

  const [ipLoc, gpsLoc] = await Promise.all([
    ipPromise,
    Promise.race([
      gpsPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 300)),
    ]),
  ]);

  if (gpsLoc) return gpsLoc;
  if (ipLoc) return ipLoc;

  // 若 IP 定位全部失败，兜底等待 GPS 直到其自身超时
  return gpsPromise;
}
