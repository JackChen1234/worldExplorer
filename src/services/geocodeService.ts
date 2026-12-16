import type {
  MapNetworkMode,
  ReverseLookupResult,
  SearchPlaceResult,
} from '../types/map';
import { WORLD_CAPITALS } from '../data/worldCapitals';
import { fetchJsonWithTimeout as fetchJson } from '../utils/http';

const searchCache = new Map<string, SearchPlaceResult[]>();

export async function searchPlacesByKeyword(
  keyword: string
): Promise<SearchPlaceResult[]> {
  const q = keyword.trim();
  if (q.length < 2) return [];

  const cached = searchCache.get(q.toLowerCase());
  if (cached) return cached;

  const results: SearchPlaceResult[] = [];

  // 1. ArcGIS findAddressCandidates (langCode=ZH)
  const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(
    q
  )}&langCode=ZH&maxLocations=5&outFields=PlaceName,Place_addr,Type&f=pjson`;
  const arcgisData = (await fetchJson(arcgisUrl, 4500)) as {
    candidates?: Array<{
      address: string;
      location: { x: number; y: number };
      attributes?: { PlaceName?: string; Place_addr?: string; Type?: string };
    }>;
  } | null;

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

  // 2. Photon 回退/补充
  if (results.length < 3) {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5`;
    const photonData = (await fetchJson(photonUrl, 4500)) as {
      features?: Array<{
        geometry: { coordinates: [number, number] };
        properties: { name?: string; city?: string; country?: string; osm_value?: string };
      }>;
    } | null;

    if (photonData?.features?.length) {
      for (const f of photonData.features) {
        const [lng, lat] = f.geometry.coordinates;
        const name = f.properties.name || q;
        const subtitle = [f.properties.city, f.properties.country].filter(Boolean).join(', ') || 'Photon 地名';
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

  // 3. OSM Nominatim 回退
  if (results.length === 0) {
    const osmUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      q
    )}&format=json&limit=5&accept-language=zh-CN,en`;
    const osmData = (await fetchJson(osmUrl, 4500)) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
      type?: string;
    }> | null;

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

  // 4. 中文维基百科地理坐标检索
  if (results.length === 0) {
    const wikiUrl = `https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      q
    )}&srlimit=3&format=json&origin=*`;
    await fetchJson(wikiUrl, 4500);
  }

  searchCache.set(q.toLowerCase(), results);
  return results;
}

export async function reverseLookupLocation(
  lat: number,
  lng: number,
  networkMode: MapNetworkMode = 'global'
): Promise<ReverseLookupResult> {
  const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lng},${lat}&langCode=ZH&f=pjson`;
  const osmUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=zh-CN,en`;

  const [arcgisData, osmData] = await Promise.all([
    fetchJson(arcgisUrl, 4500) as Promise<{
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
      : (fetchJson(osmUrl, 4500) as Promise<{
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
  if (networkMode === 'global' && wikiTarget) {
    const wikiRes = (await fetchJson(
      `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTarget)}`,
      3500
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
