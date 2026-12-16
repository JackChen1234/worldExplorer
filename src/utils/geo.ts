import { feature, merge } from 'topojson-client';
import type { Topology, GeometryCollection, Polygon, MultiPolygon } from 'topojson-specification';
import statesAtlas from 'us-atlas/states-10m.json';
import worldAtlas from 'world-atlas/countries-50m.json';
import type { MapEntity } from '../types/map';

const EARTH_RADIUS_KM = 6371;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

let cachedUsStatesGeoJSON: GeoJSON.FeatureCollection | null = null;
let cachedWorldCountriesGeoJSON: GeoJSON.FeatureCollection | null = null;
let cachedWorldOutlineGeoJSON: GeoJSON.FeatureCollection | null = null;

export function getUsStatesGeoJSON(): GeoJSON.FeatureCollection {
  if (cachedUsStatesGeoJSON) return cachedUsStatesGeoJSON;
  const topo = statesAtlas as unknown as Topology<{
    states: GeometryCollection;
  }>;
  cachedUsStatesGeoJSON = feature(topo, topo.objects.states) as unknown as GeoJSON.FeatureCollection;
  return cachedUsStatesGeoJSON;
}

export function getWorldCountriesGeoJSON(): GeoJSON.FeatureCollection {
  if (cachedWorldCountriesGeoJSON) return cachedWorldCountriesGeoJSON;
  const topo = worldAtlas as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  cachedWorldCountriesGeoJSON = feature(
    topo,
    topo.objects.countries
  ) as unknown as GeoJSON.FeatureCollection;
  return cachedWorldCountriesGeoJSON;
}

export function getWorldOutlineGeoJSON(): GeoJSON.FeatureCollection {
  if (cachedWorldOutlineGeoJSON) return cachedWorldOutlineGeoJSON;
  const topo = worldAtlas as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  const polygons = topo.objects.countries.geometries.filter(
    (g): g is Polygon | MultiPolygon =>
      g.type === 'Polygon' || g.type === 'MultiPolygon'
  );
  const merged = merge(topo, polygons);
  cachedWorldOutlineGeoJSON = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'World Landmass' },
        geometry: merged as GeoJSON.Geometry,
      },
    ],
  };
  return cachedWorldOutlineGeoJSON;
}

/**
 * Haversine 大圆距离（km）
 */
export function getDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG_TO_RAD) *
      Math.cos(lat2 * DEG_TO_RAD) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * 球面多边形面积（km²），基于球面过剩近似公式
 */
export function getPolygonAreaKm2(points: Array<[number, number]>): number {
  if (points.length < 3) return 0;
  let total = 0;
  const len = points.length;
  for (let i = 0; i < len; i++) {
    const [lng1, lat1] = points[i];
    const [lng2, lat2] = points[(i + 1) % len];
    total +=
      (lng2 - lng1) *
      DEG_TO_RAD *
      (2 + Math.sin(lat1 * DEG_TO_RAD) + Math.sin(lat2 * DEG_TO_RAD));
  }
  return Math.abs((total * EARTH_RADIUS_KM * EARTH_RADIUS_KM) / 2);
}

/**
 * 空间检索：查找附近实体
 */
export function getNearbyEntities(
  target: { id?: string; lat: number; lng: number },
  allEntities: MapEntity[],
  radiusKm = 55,
  limit = 6
): Array<{ entity: MapEntity; distanceKm: number }> {
  return allEntities
    .filter((e) => e.id !== target.id)
    .map((entity) => ({
      entity,
      distanceKm: getDistanceKm(target.lat, target.lng, entity.lat, entity.lng),
    }))
    .filter((item) => item.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

/**
 * 同场馆实体聚合
 */
export function getSharedVenueEntities(
  target: MapEntity,
  allEntities: MapEntity[]
): MapEntity[] {
  const venueNorm = target.venueOrHQ.trim().toLowerCase();
  return allEntities.filter((e) => {
    if (e.id === target.id) return false;
    if (e.venueOrHQ.trim().toLowerCase() === venueNorm) return true;
    return getDistanceKm(target.lat, target.lng, e.lat, e.lng) < 0.25;
  });
}

/**
 * 生成两点间的大圆弧线 GeoJSON
 */
export function createArcGeoJSON(
  from: [number, number],
  to: [number, number],
  steps = 48
): GeoJSON.Feature<GeoJSON.LineString> {
  const [lng1, lat1] = from;
  const [lng2, lat2] = to;

  const phi1 = lat1 * DEG_TO_RAD;
  const lam1 = lng1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const lam2 = lng2 * DEG_TO_RAD;

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((phi2 - phi1) / 2) ** 2 +
          Math.cos(phi1) * Math.cos(phi2) * Math.sin((lam2 - lam1) / 2) ** 2
      )
    );

  const coordinates: Array<[number, number]> = [];
  if (d < 1e-6) {
    coordinates.push([lng1, lat1], [lng2, lat2]);
  } else {
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const A = Math.sin((1 - f) * d) / Math.sin(d);
      const B = Math.sin(f * d) / Math.sin(d);
      const x =
        A * Math.cos(phi1) * Math.cos(lam1) + B * Math.cos(phi2) * Math.cos(lam2);
      const y =
        A * Math.cos(phi1) * Math.sin(lam1) + B * Math.cos(phi2) * Math.sin(lam2);
      const z = A * Math.sin(phi1) + B * Math.sin(phi2);
      const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * RAD_TO_DEG;
      const lng = Math.atan2(y, x) * RAD_TO_DEG;
      coordinates.push([lng, lat]);
    }
  }

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates,
    },
  };
}

/**
 * 计算全球昼夜晨昏线阴影多边形 GeoJSON
 */
export function getDayNightTerminatorGeoJSON(
  date: Date = new Date()
): GeoJSON.FeatureCollection {
  const dayOfYear =
    Math.floor(
      (date.getTime() - new Date(Date.UTC(date.getUTCFullYear(), 0, 0)).getTime()) /
        86400000
    ) || 1;
  // 太阳赤纬角（近似）
  const declRad = -23.44 * DEG_TO_RAD * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  // 太阳直射点经度
  const sunLng = (12 - utcHours) * 15;

  const nightCoords: Array<[number, number]> = [];
  const tanDecl = Math.tan(declRad);

  for (let lng = -180; lng <= 180; lng += 3) {
    const ha = (lng - sunLng) * DEG_TO_RAD;
    let lat = Math.atan(-Math.cos(ha) / (tanDecl || 1e-6)) * RAD_TO_DEG;
    if (!Number.isFinite(lat)) lat = 0;
    nightCoords.push([lng, lat]);
  }

  // 根据太阳赤纬决定阴影覆盖南极还是北极侧
  const nightPoleLat = declRad >= 0 ? -89.9 : 89.9;
  const ring: Array<[number, number]> = [
    ...nightCoords,
    [180, nightPoleLat],
    [-180, nightPoleLat],
    nightCoords[0],
  ];

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'Night Terminator' },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      },
    ],
  };
}

/**
 * 经纬参考线：赤道、南北回归线、南北极圈及主要经线
 */
export function getGeoReferenceLinesGeoJSON(): GeoJSON.FeatureCollection {
  const specialLatitudes = [
    { lat: 0, label: '赤道 Equator (0°)' },
    { lat: 23.436, label: '北回归线 (23.4°N)' },
    { lat: -23.436, label: '南回归线 (23.4°S)' },
    { lat: 66.564, label: '北极圈 (66.6°N)' },
    { lat: -66.564, label: '南极圈 (66.6°S)' },
  ];

  const features: GeoJSON.Feature[] = specialLatitudes.map((item) => ({
    type: 'Feature',
    properties: { label: item.label, kind: 'parallel' },
    geometry: {
      type: 'LineString',
      coordinates: [
        [-180, item.lat],
        [0, item.lat],
        [180, item.lat],
      ],
    },
  }));

  // 本初子午线与国际日期变更线
  features.push({
    type: 'Feature',
    properties: { label: '本初子午线 (0°)', kind: 'meridian' },
    geometry: {
      type: 'LineString',
      coordinates: [
        [0, -85],
        [0, 85],
      ],
    },
  });
  features.push({
    type: 'Feature',
    properties: { label: '国际日期变更线 (180°)', kind: 'meridian' },
    geometry: {
      type: 'LineString',
      coordinates: [
        [180, -85],
        [180, 85],
      ],
    },
  });

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * 经纬参考线标注点（在多经度位置分布，确保全球任意视角可见）
 */
export function getGeoReferenceLabelsGeoJSON(): GeoJSON.FeatureCollection {
  const parallels = [
    { id: 'eq', lat: 0, label: '赤道 · 0°' },
    { id: 'tropic-n', lat: 23.436, label: '北回归线 · 23.4°N' },
    { id: 'tropic-s', lat: -23.436, label: '南回归线 · 23.4°S' },
    { id: 'arctic', lat: 66.564, label: '北极圈 · 66.6°N' },
    { id: 'antarctic', lat: -66.564, label: '南极圈 · 66.6°S' },
  ];

  const features: GeoJSON.Feature[] = [];
  const sampleLngs = [-140, -30, 85];

  for (const p of parallels) {
    for (const lng of sampleLngs) {
      features.push({
        type: 'Feature',
        properties: { id: `geolabel-${p.id}`, label: p.label },
        geometry: { type: 'Point', coordinates: [lng, p.lat] },
      });
    }
  }

  for (const lat of [18, -32]) {
    features.push({
      type: 'Feature',
      properties: { id: 'geolabel-prime', label: '本初子午线 · 0°' },
      geometry: { type: 'Point', coordinates: [0, lat] },
    });
    features.push({
      type: 'Feature',
      properties: { id: 'geolabel-idl', label: '国际日期变更线 · 180°' },
      geometry: { type: 'Point', coordinates: [179.5, lat] },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * 昼夜晨昏线标注点（太阳直射点、晨线日出、昏线日落）
 */
export function getTerminatorLabelsGeoJSON(
  date: Date = new Date()
): GeoJSON.FeatureCollection {
  const dayOfYear =
    Math.floor(
      (date.getTime() - new Date(Date.UTC(date.getUTCFullYear(), 0, 0)).getTime()) /
        86400000
    ) || 1;
  const declDeg = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  let sunLng = (12 - utcHours) * 15;
  if (sunLng > 180) sunLng -= 360;
  if (sunLng < -180) sunLng += 360;

  const normalizeLng = (lng: number) => {
    let x = lng;
    while (x > 180) x -= 360;
    while (x < -180) x += 360;
    return x;
  };

  const dawnLng = normalizeLng(sunLng - 90);
  const duskLng = normalizeLng(sunLng + 90);

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { id: 'term-subsolar', label: '☀ 太阳直射点' },
        geometry: { type: 'Point', coordinates: [sunLng, declDeg] },
      },
      {
        type: 'Feature',
        properties: { id: 'term-dawn', label: '🌅 晨线 · 日出' },
        geometry: { type: 'Point', coordinates: [dawnLng, 0] },
      },
      {
        type: 'Feature',
        properties: { id: 'term-dusk', label: '🌇 昏线 · 日落' },
        geometry: { type: 'Point', coordinates: [duskLng, 0] },
      },
    ],
  };
}
