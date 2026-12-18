import type {
  MapNetworkMode,
  ReverseLookupResult,
  SearchPlaceResult,
} from '../types/map';
import { WORLD_CAPITALS } from '../data/worldCapitals';
import { fetchJsonWithTimeout as fetchJson } from '../utils/http';

const MAX_SEARCH_CACHE_SIZE = 100;
const searchCache = new Map<string, SearchPlaceResult[]>();

/**
 * 按关键词进行多源在线地名检索（ArcGIS 优先，全球模式下自动回退 Photon / OSM Nominatim）
 * @param keyword 搜索关键词（至少 2 个字符）
 * @param networkMode 网络模式：'cn' 模式下跳过国内不可达的海外回退源以避免长超时
 * @param signal 可选外部取消信号，防止输入防抖后的并发竞态
 */
export async function searchPlacesByKeyword(
  keyword: string,
  networkMode: MapNetworkMode = 'global',
  signal?: AbortSignal
): Promise<SearchPlaceResult[]> {
  const q = keyword.trim();
  if (q.length < 2 || signal?.aborted) return [];

  const cacheKey = `${networkMode}:${q.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const results: SearchPlaceResult[] = [];

  // 1. ArcGIS findAddressCandidates (langCode=ZH)
  const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(
    q
  )}&langCode=ZH&maxLocations=5&outFields=PlaceName,Place_addr,Type&f=pjson`;
  const arcgisData = (await fetchJson(arcgisUrl, 4500, signal)) as {
    candidates?: Array<{
      address: string;
      location: { x: number; y: number };
      attributes?: { PlaceName?: string; Place_addr?: string; Type?: string };
    }>;
  } | null;

  if (signal?.aborted) return [];

  if (arcgisData?.candidates?.length) {
    for (const c of arcgisData.candidates) {
      results.push({
        id: `arcgis-${c.location.x.toFixed(4)}-${c.location.y.toFixed(4)}`,
        name: c.attributes?.PlaceName || c.address,
        subtitle: c.attributes?.Place_addr || c.address,
        lat: c.location.y,
        lng: c.location.x,
        placeType: c.attributes?.Type || '地点',
        source: 'arcgis',
      });
    }
  }

  // 2. Photon 回退/补充（国内模式跳过海外源以减少超时阻塞）
  if (networkMode === 'global' && results.length < 3 && !signal?.aborted) {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5`;
    const photonData = (await fetchJson(photonUrl, 4500, signal)) as {
      features?: Array<{
        geometry: { coordinates: [number, number] };
        properties: { name?: string; city?: string; country?: string; osm_value?: string };
      }>;
    } | null;

    if (signal?.aborted) return [];

    if (photonData?.features?.length) {
      for (const f of photonData.features) {
        const [lng, lat] = f.geometry.coordinates;
        const name = f.properties.name || q;
        const subtitle =
          [f.properties.city, f.properties.country].filter(Boolean).join(', ') || 'Photon 地名';
        results.push({
          id: `photon-${lng.toFixed(4)}-${lat.toFixed(4)}`,
          name,
          subtitle,
          lat,
          lng,
          placeType: f.properties.osm_value,
          source: 'photon',
        });
      }
    }
  }

  // 3. OSM Nominatim 回退（国内模式跳过）
  if (networkMode === 'global' && results.length === 0 && !signal?.aborted) {
    const osmUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      q
    )}&format=json&limit=5&accept-language=zh-CN,en`;
    const osmData = (await fetchJson(osmUrl, 4500, signal)) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
      type?: string;
    }> | null;

    if (signal?.aborted) return [];

    if (Array.isArray(osmData)) {
      for (const item of osmData) {
        const parts = item.display_name.split(',');
        results.push({
          id: `osm-${item.place_id}`,
          name: parts[0]?.trim() || item.display_name,
          subtitle: parts.slice(1, 4).join(', ').trim(),
          lat: Number(item.lat),
          lng: Number(item.lon),
          placeType: item.type,
          source: 'nominatim',
        });
      }
    }
  }

  // 仅缓存非空结果，避免偶发网络超时导致整个会话永久命中空缓存
  if (results.length > 0 && !signal?.aborted) {
    if (searchCache.size >= MAX_SEARCH_CACHE_SIZE) {
      const oldestKey = searchCache.keys().next().value;
      if (oldestKey !== undefined) searchCache.delete(oldestKey);
    }
    searchCache.set(cacheKey, results);
  }

  return results;
}

/**
 * 坐标逆地理编码：解析地名、行政区、国家代码及中文维基简介
 * @param lat 纬度
 * @param lng 经度
 * @param networkMode 网络模式
 * @param signal 可选外部取消信号
 */
export async function reverseLookupLocation(
  lat: number,
  lng: number,
  networkMode: MapNetworkMode = 'global',
  signal?: AbortSignal
): Promise<ReverseLookupResult> {
  const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lng},${lat}&langCode=ZH&f=pjson`;
  const osmUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=zh-CN,en`;

  const [arcgisData, osmData] = await Promise.all([
    fetchJson(arcgisUrl, 4500, signal) as Promise<{
      address?: {
        Match_addr?: string;
        LongLabel?: string;
        City?: string;
        Region?: string;
        CntryName?: string;
        Type?: string;
      };
    } | null>,
    networkMode === 'cn'
      ? Promise.resolve(null)
      : (fetchJson(osmUrl, 4500, signal) as Promise<{
          name?: string;
          display_name?: string;
          type?: string;
          address?: {
            city?: string;
            town?: string;
            state?: string;
            country?: string;
            country_code?: string;
          };
        } | null>),
  ]);

  const name =
    osmData?.name ||
    arcgisData?.address?.City ||
    osmData?.address?.city ||
    osmData?.address?.town ||
    arcgisData?.address?.Match_addr ||
    `坐标 (${lat.toFixed(3)}, ${lng.toFixed(3)})`;

  const subtitle =
    arcgisData?.address?.LongLabel ||
    osmData?.display_name ||
    [arcgisData?.address?.Region, arcgisData?.address?.CntryName].filter(Boolean).join(' · ') ||
    `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`;

  const placeType = arcgisData?.address?.Type || osmData?.type || '地理坐标点';

  let wikiSummary: string | undefined;
  let wikiUrl: string | undefined;

  const wikiTarget = osmData?.address?.city || osmData?.name || arcgisData?.address?.City;
  if (networkMode === 'global' && wikiTarget && !signal?.aborted) {
    const wikiRes = (await fetchJson(
      `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTarget)}`,
      3500,
      signal
    )) as {
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    } | null;

    if (wikiRes?.extract) {
      wikiSummary = wikiRes.extract;
      wikiUrl = wikiRes.content_urls?.desktop?.page;
    }
  }

  const countryName =
    osmData?.address?.country || arcgisData?.address?.CntryName || undefined;
  let countryCode = osmData?.address?.country_code
    ? osmData.address.country_code.toUpperCase()
    : undefined;

  if (!countryCode && countryName) {
    const norm = countryName.toLowerCase();
    const matched = WORLD_CAPITALS.find(
      (c) =>
        c.countryZh.toLowerCase() === norm ||
        c.countryEn.toLowerCase() === norm ||
        norm.includes(c.countryZh.toLowerCase())
    );
    if (matched) countryCode = matched.countryCode;
  }

  return {
    name,
    subtitle,
    lat,
    lng,
    placeType,
    address: arcgisData?.address?.LongLabel || osmData?.display_name,
    countryName,
    countryCode,
    wikiSummary,
    wikiUrl,
  };
}
