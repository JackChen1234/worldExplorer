import type {
  MapNetworkMode,
  ReverseLookupResult,
  SearchPlaceResult,
} from '../types/map';
import { WORLD_CAPITALS } from '../data/worldCapitals';
import { fetchJsonWithTimeout as fetchJson } from '../utils/http';

const MAX_SEARCH_CACHE_SIZE = 100;
const MAX_REVERSE_CACHE_SIZE = 100;
const searchCache = new Map<string, SearchPlaceResult[]>();
const reverseCache = new Map<string, ReverseLookupResult>();

async function fetchNominatimSearch(
  query: string,
  signal?: AbortSignal
): Promise<SearchPlaceResult[]> {
  const osmUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    query
  )}&format=jsonv2&limit=5&namedetails=1&accept-language=zh-CN,en`;
  const osmData = (await fetchJson(osmUrl, 4500, signal)) as Array<{
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
    type?: string;
    namedetails?: Record<string, string>;
  }> | null;

  if (!Array.isArray(osmData) || signal?.aborted) return [];

  return osmData.map((item) => {
    const parts = item.display_name.split(',');
    const zhName = item.namedetails?.['name:zh'] || item.namedetails?.['name:zh-Hans'];
    return {
      id: `osm-${item.place_id}`,
      name: zhName || parts[0]?.trim() || item.display_name,
      subtitle: parts.slice(1, 4).join(', ').trim(),
      lat: Number(item.lat),
      lng: Number(item.lon),
      placeType: item.type,
      source: 'nominatim' as const,
    };
  });
}

async function fetchWikipediaGeoAndEnTitles(
  query: string,
  signal?: AbortSignal
): Promise<{ geoResults: SearchPlaceResult[]; englishTitles: string[] }> {
  const url = `https://zh.wikipedia.org/w/api.php?action=query&origin=*&format=json&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=5&prop=coordinates|langlinks|extracts&exintro=1&explaintext=1&exsentences=2&lllang=en`;
  const data = (await fetchJson(url, 4000, signal)) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          title: string;
          extract?: string;
          coordinates?: Array<{ lat: number; lon: number }>;
          langlinks?: Array<{ '*': string }>;
        }
      >;
    };
  } | null;

  if (!data?.query?.pages || signal?.aborted) {
    return { geoResults: [], englishTitles: [] };
  }

  const geoResults: SearchPlaceResult[] = [];
  const englishTitles: string[] = [];

  for (const page of Object.values(data.query.pages)) {
    const coord = page.coordinates?.[0];
    if (coord && Number.isFinite(coord.lat) && Number.isFinite(coord.lon)) {
      geoResults.push({
        id: `wiki-${page.pageid}`,
        name: page.title,
        subtitle: page.extract?.slice(0, 80) || '维基百科地理词条',
        lat: coord.lat,
        lng: coord.lon,
        placeType: '维基百科地标',
        source: 'wikipedia',
      });
    }
    const enTitle = page.langlinks?.[0]?.['*'];
    if (enTitle) englishTitles.push(enTitle);
  }

  return { geoResults, englishTitles };
}

/**
 * 基于 OSM extratags 构建建筑/地标结构化兜底摘要（用于维基百科无词条时补充信息）
 */
export function buildExtratagsFallbackSummary(
  buildingName: string | undefined,
  placeType: string | undefined,
  address: string | undefined,
  extratags?: Record<string, string>
): string | undefined {
  const tags = extratags ?? {};
  const parts: string[] = [];
  if (tags.description) {
    parts.push(tags.description);
  }

  const meta: string[] = [];
  if (placeType && placeType !== '地理坐标点') meta.push(`类型：${placeType}`);
  if (tags.start_date || tags.year_built) {
    meta.push(`建成年份：${tags.start_date || tags.year_built}`);
  }
  if (tags.architect) meta.push(`建筑师：${tags.architect}`);
  if (tags.height) meta.push(`高度：${tags.height}`);
  if (tags.length) meta.push(`长度：${tags.length}`);
  if (tags.operator) meta.push(`运营/管理：${tags.operator}`);

  if (meta.length > 0) {
    parts.push(meta.join(' · '));
  }
  if (parts.length === 0 && buildingName && address) {
    return `${buildingName}，位于 ${address}。`;
  }
  return parts.length > 0 ? parts.join('\n') : undefined;
}

/**
 * 按关键词进行多源在线地名检索（ArcGIS 优先，全球模式下自动回退 Photon / OSM Nominatim / Wikipedia 中英跨语言检索）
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
    const osmResults = await fetchNominatimSearch(q, signal);
    results.push(...osmResults);
  }

  // 4. Wikipedia 中→英跨语言回退（提升中文搜海外地标命中率，国内模式跳过）
  if (networkMode === 'global' && results.length === 0 && !signal?.aborted) {
    const wikiData = await fetchWikipediaGeoAndEnTitles(q, signal);
    if (wikiData.geoResults.length > 0) {
      results.push(...wikiData.geoResults);
    } else if (wikiData.englishTitles.length > 0 && !signal?.aborted) {
      const enOsmResults = await fetchNominatimSearch(wikiData.englishTitles[0], signal);
      results.push(...enOsmResults);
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
 * 坐标逆地理编码：解析地名、行政区、国家代码、中文维基简介及 OSM 建筑元信息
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
  const revKey = `${networkMode}:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = reverseCache.get(revKey);
  if (cached) return cached;

  const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lng},${lat}&langCode=ZH&f=pjson`;
  const osmUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&zoom=18&format=jsonv2&addressdetails=1&extratags=1&namedetails=1&accept-language=zh-CN,en`;

  const [arcgisData, osmData] = await Promise.all([
    fetchJson(arcgisUrl, 4500, signal) as Promise<{
      address?: {
        Match_addr?: string;
        LongLabel?: string;
        PlaceName?: string;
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
          namedetails?: Record<string, string>;
          extratags?: Record<string, string>;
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
    osmData?.namedetails?.['name:zh'] ||
    osmData?.namedetails?.['name:zh-Hans'] ||
    osmData?.name ||
    arcgisData?.address?.PlaceName ||
    arcgisData?.address?.City ||
    osmData?.address?.city ||
    osmData?.address?.town ||
    arcgisData?.address?.Match_addr ||
    `坐标 (${lat.toFixed(3)}, ${lng.toFixed(3)})`;

  const address = arcgisData?.address?.LongLabel || osmData?.display_name;
  const subtitle =
    address ||
    [arcgisData?.address?.Region, arcgisData?.address?.CntryName].filter(Boolean).join(' · ') ||
    `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`;

  const placeType = arcgisData?.address?.Type || osmData?.type || '地理坐标点';

  let wikiSummary: string | undefined;
  let wikiUrl: string | undefined;

  if (networkMode === 'global' && !signal?.aborted) {
    const wikiTag = osmData?.extratags?.wikipedia;
    let wikiLang = 'zh';
    let wikiTitle = osmData?.address?.city || osmData?.name || arcgisData?.address?.City;

    if (wikiTag && wikiTag.includes(':')) {
      const idx = wikiTag.indexOf(':');
      wikiLang = wikiTag.slice(0, idx) || 'zh';
      wikiTitle = wikiTag.slice(idx + 1);
    }

    if (wikiTitle) {
      const wikiRes = (await fetchJson(
        `https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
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
  }

  // 若无维基简介，用 OSM extratags（建成年份、建筑师、高度、长度等）生成结构化摘要
  if (!wikiSummary) {
    wikiSummary = buildExtratagsFallbackSummary(name, placeType, address, osmData?.extratags);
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

  const result: ReverseLookupResult = {
    name,
    subtitle,
    lat,
    lng,
    placeType,
    address,
    countryName,
    countryCode,
    wikiSummary,
    wikiUrl,
  };

  if (!signal?.aborted) {
    if (reverseCache.size >= MAX_REVERSE_CACHE_SIZE) {
      const oldestKey = reverseCache.keys().next().value;
      if (oldestKey !== undefined) reverseCache.delete(oldestKey);
    }
    reverseCache.set(revKey, result);
  }

  return result;
}
