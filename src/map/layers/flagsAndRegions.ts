import maplibregl from 'maplibre-gl';
import type { MapNetworkMode, OverlayLayersState } from '../../types/map';
import {
  WORLD_CAPITALS,
  WORLD_MAJOR_CITIES,
  WORLD_PORTS,
} from '../../data/worldCapitals';
import { CHINA_PROVINCES, GLOBAL_REGIONS } from '../../data/regions';
import { US_STATES } from '../../data/states';
import {
  SPRITE_DPR,
  createFlagLabelImageData,
  createPortLabelImageData,
  createRegionLabelImageData,
  createTextLabelImageData,
} from '../../utils/mapSprites';
import { setVisibility } from './shared';

const flagImageCache = new Map<string, HTMLImageElement>();
const flagLoadingSet = new Set<string>();
const lastRegionThemeMap = new WeakMap<maplibregl.Map, boolean>();

const ALL_SUB_REGIONS = [
  ...CHINA_PROVINCES,
  ...GLOBAL_REGIONS,
  ...US_STATES.map((s) => ({
    id: `us-${s.code.toLowerCase()}`,
    nameZh: s.nameZh,
    lat: s.lat,
    lng: s.lng,
  })),
];

function getFlagUrl(code: string, networkMode: MapNetworkMode): string {
  const lower = code.toLowerCase();
  if (networkMode === 'cn') {
    return `https://fastly.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/${lower}.svg`;
  }
  return `https://flagcdn.com/w40/${lower}.png`;
}

function registerCountryFlagSprites(
  map: maplibregl.Map,
  items: typeof WORLD_CAPITALS,
  prefix: string,
  useCountryName: boolean,
  networkMode: MapNetworkMode,
  isDark: boolean
) {
  for (const item of items) {
    const code = item.countryCode.toUpperCase();
    const spriteId = `${prefix}-${item.id}`;
    const labelText = useCountryName ? item.countryZh : item.nameZh;
    const cachedImg = flagImageCache.get(code) || null;

    if (!map.hasImage(spriteId)) {
      const sprite = createFlagLabelImageData(cachedImg, code, labelText, undefined, isDark);
      map.addImage(spriteId, sprite, { pixelRatio: SPRITE_DPR });
    }

    if (!cachedImg && !flagLoadingSet.has(code)) {
      flagLoadingSet.add(code);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        flagImageCache.set(code, img);
        const refreshList = (
          list: typeof WORLD_CAPITALS,
          pfx: string,
          asCountry: boolean
        ) => {
          for (const entry of list) {
            if (entry.countryCode.toUpperCase() !== code) continue;
            const id = `${pfx}-${entry.id}`;
            if (!map.hasImage(id)) continue;
            const txt = asCountry ? entry.countryZh : entry.nameZh;
            try {
              map.updateImage(id, createFlagLabelImageData(img, code, txt, undefined, isDark));
            } catch {
              // ignore if map disposed
            }
          }
        };
        refreshList(WORLD_CAPITALS, 'country-flag', true);
        refreshList(WORLD_MAJOR_CITIES, 'major-city', false);
        map.triggerRepaint();
      };
      img.onerror = () => {
        flagLoadingSet.delete(code);
      };
      img.src = getFlagUrl(code, networkMode);
    }
  }
}

/** 同步国家国旗、首都、主要城市、国际港口及省/州行政区中文标签图层 */
export function syncFlagsRegionsAndCities(
  map: maplibregl.Map,
  ov: OverlayLayersState,
  isDark: boolean,
  networkMode: MapNetworkMode
) {
  // 1. 国家国旗 + 国家名（置于每个国家地图中心，全图视角清晰可见）
  registerCountryFlagSprites(map, WORLD_CAPITALS, 'country-flag', true, networkMode, isDark);
  if (!map.getSource('world-country-flags')) {
    map.addSource('world-country-flags', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: WORLD_CAPITALS.map((c) => ({
          type: 'Feature',
          properties: { spriteId: `country-flag-${c.id}` },
          geometry: {
            type: 'Point',
            coordinates: [c.centerLng ?? c.lng, c.centerLat ?? c.lat],
          },
        })),
      },
    });
    map.addLayer({
      id: 'world-country-flags-label',
      type: 'symbol',
      source: 'world-country-flags',
      layout: {
        'icon-image': ['get', 'spriteId'],
        'icon-anchor': 'center',
        'icon-allow-overlap': false,
        'icon-padding': 1,
        'symbol-sort-key': 0,
      },
    });
  }
  setVisibility(map, 'world-country-flags-label', ov.flags);

  // 2. 首都点位与首都中文名称（不含国旗，zoom >= 2.5 显示于首都坐标处）
  const capitalColor = isDark ? '#fca5a5' : '#991b1b';
  for (const c of WORLD_CAPITALS) {
    const capSpriteId = `cap-name-${c.id}`;
    if (!map.hasImage(capSpriteId)) {
      map.addImage(
        capSpriteId,
        createTextLabelImageData(`★ ${c.nameZh}`, capitalColor, isDark),
        { pixelRatio: SPRITE_DPR }
      );
    }
  }
  if (!map.getSource('world-capitals')) {
    map.addSource('world-capitals', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: WORLD_CAPITALS.map((c) => ({
          type: 'Feature',
          properties: { spriteId: `cap-name-${c.id}` },
          geometry: { type: 'Point', coordinates: [c.lng, c.lat] },
        })),
      },
    });
    map.addLayer({
      id: 'world-capitals-dot',
      type: 'circle',
      source: 'world-capitals',
      minzoom: 2.4,
      paint: {
        'circle-radius': 2.5,
        'circle-color': isDark ? '#f87171' : '#dc2626',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1,
      },
    });
    map.addLayer({
      id: 'world-capitals-label',
      type: 'symbol',
      source: 'world-capitals',
      minzoom: 2.5,
      layout: {
        'icon-image': ['get', 'spriteId'],
        'icon-anchor': 'bottom',
        'icon-offset': [0, -4],
        'icon-allow-overlap': false,
        'icon-padding': 1,
        'symbol-sort-key': 2,
      },
    });
  }
  setVisibility(map, 'world-capitals-dot', ov.flags);
  setVisibility(map, 'world-capitals-label', ov.flags);

  // 3. 主要城市（zoom >= 4.0）
  registerCountryFlagSprites(map, WORLD_MAJOR_CITIES, 'major-city', false, networkMode, isDark);
  if (!map.getSource('world-major-cities')) {
    map.addSource('world-major-cities', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: WORLD_MAJOR_CITIES.map((c) => ({
          type: 'Feature',
          properties: { spriteId: `major-city-${c.id}` },
          geometry: { type: 'Point', coordinates: [c.lng, c.lat] },
        })),
      },
    });
    map.addLayer({
      id: 'world-major-cities-dot',
      type: 'circle',
      source: 'world-major-cities',
      minzoom: 4.0,
      paint: {
        'circle-radius': 2.2,
        'circle-color': isDark ? '#93c5fd' : '#0284c7',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1,
      },
    });
    map.addLayer({
      id: 'world-major-cities-label',
      type: 'symbol',
      source: 'world-major-cities',
      minzoom: 4.0,
      layout: {
        'icon-image': ['get', 'spriteId'],
        'icon-anchor': 'bottom',
        'icon-offset': [0, -4],
        'icon-allow-overlap': false,
        'icon-padding': 0,
      },
    });
  }
  setVisibility(map, 'world-major-cities-dot', ov.flags);
  setVisibility(map, 'world-major-cities-label', ov.flags);

  // 4. 国际港口（zoom >= 4.8）
  for (const port of WORLD_PORTS) {
    const id = `port-sprite-${port.id}`;
    if (!map.hasImage(id)) {
      map.addImage(id, createPortLabelImageData(port.nameZh, isDark), {
        pixelRatio: SPRITE_DPR,
      });
    }
  }
  if (!map.getSource('world-ports')) {
    map.addSource('world-ports', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: WORLD_PORTS.map((p) => ({
          type: 'Feature',
          properties: { spriteId: `port-sprite-${p.id}` },
          geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        })),
      },
    });
    map.addLayer({
      id: 'world-ports-dot',
      type: 'circle',
      source: 'world-ports',
      minzoom: 4.8,
      paint: {
        'circle-radius': 3.5,
        'circle-color': '#38bdf8',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1.2,
      },
    });
    map.addLayer({
      id: 'world-ports-label',
      type: 'symbol',
      source: 'world-ports',
      minzoom: 4.8,
      layout: {
        'icon-image': ['get', 'spriteId'],
        'icon-anchor': 'top',
        'icon-offset': [0, 6],
        'icon-allow-overlap': false,
        'icon-padding': 2,
      },
    });
  }
  setVisibility(map, 'world-ports-dot', ov.flags);
  setVisibility(map, 'world-ports-label', ov.flags);

  // 5. 中文省/州标签（zoom >= 3.8），仅在首次创建或深浅主题变化时刷新 GeoJSON
  const regSrc = map.getSource('world-regions') as maplibregl.GeoJSONSource | undefined;
  if (!regSrc || lastRegionThemeMap.get(map) !== isDark) {
    for (const reg of ALL_SUB_REGIONS) {
      const id = `reg-sprite-${reg.id}-${isDark ? 'd' : 'l'}`;
      if (!map.hasImage(id)) {
        map.addImage(id, createRegionLabelImageData(reg.nameZh, isDark), {
          pixelRatio: SPRITE_DPR,
        });
      }
    }
    const regionsGeo: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: ALL_SUB_REGIONS.map((r) => ({
        type: 'Feature',
        properties: { spriteId: `reg-sprite-${r.id}-${isDark ? 'd' : 'l'}` },
        geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
      })),
    };
    if (regSrc) {
      regSrc.setData(regionsGeo);
    } else {
      map.addSource('world-regions', { type: 'geojson', data: regionsGeo });
      map.addLayer({
        id: 'world-regions-label',
        type: 'symbol',
        source: 'world-regions',
        minzoom: 3.8,
        maxzoom: 11,
        layout: {
          'icon-image': ['get', 'spriteId'],
          'icon-allow-overlap': false,
          'icon-padding': 1,
          'symbol-sort-key': 1,
        },
      });
    }
    lastRegionThemeMap.set(map, isDark);
  }
  setVisibility(map, 'world-regions-label', ov.states || ov.flags);

  // 6. OpenFreeMap 全球省/州、城市与城镇标签
  if (map.getSource('openfreemap') && !map.getLayer('openfreemap-states-label')) {
    map.addLayer({
      id: 'openfreemap-states-label',
      type: 'symbol',
      source: 'openfreemap',
      'source-layer': 'place',
      minzoom: 4.2,
      maxzoom: 10.5,
      filter: ['in', 'class', 'state', 'province'],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 4.2, 9.5, 8, 12],
        'text-letter-spacing': 0.08,
        'text-transform': 'uppercase',
        'symbol-sort-key': 5,
      },
      paint: {
        'text-color': isDark ? 'rgba(203, 213, 225, 0.85)' : 'rgba(51, 65, 85, 0.85)',
        'text-halo-color': isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.9)',
        'text-halo-width': 1.5,
      },
    });
    map.addLayer({
      id: 'openfreemap-cities-layer',
      type: 'symbol',
      source: 'openfreemap',
      'source-layer': 'place',
      minzoom: 5.0,
      filter: ['==', 'class', 'city'],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 5, 10, 10, 12.5],
        'symbol-sort-key': 6,
      },
      paint: {
        'text-color': isDark ? '#e2e8f0' : '#1e293b',
        'text-halo-color': isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.9)',
        'text-halo-width': 1.4,
      },
    });
    map.addLayer({
      id: 'openfreemap-towns-layer',
      type: 'symbol',
      source: 'openfreemap',
      'source-layer': 'place',
      minzoom: 7.5,
      filter: ['==', 'class', 'town'],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 10,
        'symbol-sort-key': 8,
      },
      paint: {
        'text-color': isDark ? '#94a3b8' : '#475569',
        'text-halo-color': isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.88)',
        'text-halo-width': 1.2,
      },
    });
  }
  setVisibility(map, 'openfreemap-states-label', ov.states || ov.flags);
  setVisibility(map, 'openfreemap-cities-layer', ov.flags);
  setVisibility(map, 'openfreemap-towns-layer', ov.flags);
}
