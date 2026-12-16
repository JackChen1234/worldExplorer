import maplibregl from 'maplibre-gl';
import type {
  BaseMapStyleId,
  MapEntity,
  MapNetworkMode,
  MeasureMode,
  OverlayLayersState,
  SavedPlace,
  UserLocation,
} from '../types/map';
import { BASE_MAP_OPTIONS } from '../data/categories';
import {
  WORLD_CAPITALS,
  WORLD_MAJOR_CITIES,
  WORLD_PORTS,
} from '../data/worldCapitals';
import { CHINA_PROVINCES, GLOBAL_REGIONS } from '../data/regions';
import { US_STATES } from '../data/states';
import {
  createArcGeoJSON,
  getDayNightTerminatorGeoJSON,
  getGeoReferenceLabelsGeoJSON,
  getGeoReferenceLinesGeoJSON,
  getTerminatorLabelsGeoJSON,
  getUsStatesGeoJSON,
  getWorldCountriesGeoJSON,
  getWorldOutlineGeoJSON,
} from '../utils/geo';
import {
  fetchCitiesWeather,
  fetchRainViewerRadarTileUrl,
} from '../services/weatherService';
import {
  SPRITE_DPR,
  createFlagLabelImageData,
  createPortLabelImageData,
  createRegionLabelImageData,
  createShortBadgeImageData,
  createTextLabelImageData,
} from '../utils/mapSprites';

export interface MapSyncState {
  baseStyle: BaseMapStyleId;
  networkMode: MapNetworkMode;
  overlays: OverlayLayersState;
  entities: MapEntity[];
  selectedEntity: MapEntity | null;
  matchupOpponent: MapEntity | null;
  savedPlaces: SavedPlace[];
  showFavoritesRoute: boolean;
  userLocation: UserLocation | null;
  measureMode: MeasureMode;
  measurePoints: Array<[number, number]>;
}

const flagImageCache = new Map<string, HTMLImageElement>();
const flagLoadingSet = new Set<string>();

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
  networkMode: MapNetworkMode
) {
  for (const item of items) {
    const code = item.countryCode.toUpperCase();
    const spriteId = `${prefix}-${item.id}`;
    const labelText = useCountryName ? item.countryZh : item.nameZh;
    const cachedImg = flagImageCache.get(code) || null;

    if (!map.hasImage(spriteId)) {
      const sprite = createFlagLabelImageData(cachedImg, code, labelText);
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
              map.updateImage(id, createFlagLabelImageData(img, code, txt));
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

function setVisibility(map: maplibregl.Map, layerId: string, visible: boolean) {
  if (map.getLayer(layerId)) {
    map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
  }
}

function syncBoundariesAnd3D(
  map: maplibregl.Map,
  baseStyle: BaseMapStyleId,
  ov: OverlayLayersState,
  isDark: boolean
) {
  if (map.getSource('openfreemap') && !map.getLayer('3d-buildings')) {
    map.addLayer({
      id: '3d-buildings',
      source: 'openfreemap',
      'source-layer': 'building',
      type: 'fill-extrusion',
      minzoom: 13,
      paint: {
        'fill-extrusion-color': [
          'interpolate',
          ['linear'],
          ['coalesce', ['get', 'render_height'], 12],
          0,
          '#cbd5e1',
          50,
          '#93c5fd',
          150,
          '#60a5fa',
        ],
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 12],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.85,
      },
    });
  }
  setVisibility(map, '3d-buildings', baseStyle === '3d-city');

  if (map.getSource('openfreemap') && !map.getLayer('openfreemap-countries-line')) {
    map.addLayer({
      id: 'openfreemap-countries-line',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'boundary',
      minzoom: 4.5,
      filter: ['all', ['==', 'admin_level', 2], ['!=', 'maritime', 1]],
      paint: {
        'line-color': isDark ? '#94a3b8' : '#334155',
        'line-width': 1.1,
        'line-opacity': 0.75,
      },
    });
    map.addLayer({
      id: 'openfreemap-states-line',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'boundary',
      minzoom: 4.5,
      filter: ['all', ['==', 'admin_level', 4], ['!=', 'maritime', 1]],
      paint: {
        'line-color': '#64748b',
        'line-width': 0.75,
        'line-dasharray': [3, 2],
        'line-opacity': 0.6,
      },
    });
  }
  if (map.getLayer('openfreemap-countries-line')) {
    map.setPaintProperty(
      'openfreemap-countries-line',
      'line-color',
      isDark ? '#94a3b8' : '#334155'
    );
  }
  setVisibility(map, 'openfreemap-countries-line', ov.states);
  setVisibility(map, 'openfreemap-states-line', ov.states);

  if (!map.getSource('world-outline')) {
    map.addSource('world-outline', { type: 'geojson', data: getWorldOutlineGeoJSON() });
    map.addLayer({
      id: 'continents-line',
      type: 'line',
      source: 'world-outline',
      paint: { 'line-color': '#2563eb', 'line-width': 1, 'line-opacity': 0.4 },
    });
  }
  map.setPaintProperty(
    'continents-line',
    'line-color',
    baseStyle === 'satellite'
      ? 'rgba(255,255,255,0.22)'
      : isDark
        ? '#60a5fa'
        : '#2563eb'
  );
  map.setPaintProperty(
    'continents-line',
    'line-opacity',
    baseStyle === 'satellite' ? 0.16 : 0.4
  );
  setVisibility(map, 'continents-line', ov.states);

  if (!map.getSource('world-countries')) {
    map.addSource('world-countries', {
      type: 'geojson',
      data: getWorldCountriesGeoJSON(),
    });
    map.addLayer({
      id: 'countries-line',
      type: 'line',
      source: 'world-countries',
      maxzoom: 5.5,
      paint: {
        'line-color': isDark ? '#94a3b8' : '#334155',
        'line-width': 0.75,
        'line-opacity': 0.55,
      },
    });
  }
  map.setPaintProperty(
    'countries-line',
    'line-color',
    isDark ? '#94a3b8' : '#334155'
  );
  setVisibility(map, 'countries-line', ov.states);

  if (!map.getSource('us-states')) {
    map.addSource('us-states', { type: 'geojson', data: getUsStatesGeoJSON() });
    map.addLayer({
      id: 'us-states-line',
      type: 'line',
      source: 'us-states',
      paint: {
        'line-color': isDark ? '#94a3b8' : '#475569',
        'line-width': 0.9,
        'line-opacity': 0.5,
      },
    });
  }
  setVisibility(map, 'us-states-line', ov.states);
}

async function syncGeoAndWeather(map: maplibregl.Map, ov: OverlayLayersState) {
  if (!map.getSource('geo-lines')) {
    map.addSource('geo-lines', {
      type: 'geojson',
      data: getGeoReferenceLinesGeoJSON(),
    });
    map.addLayer({
      id: 'geo-lines-layer',
      type: 'line',
      source: 'geo-lines',
      paint: {
        'line-color': '#38bdf8',
        'line-width': 0.9,
        'line-dasharray': [5, 5],
        'line-opacity': 0.42,
      },
    });
  }
  setVisibility(map, 'geo-lines-layer', ov.geoLines);

  // 经纬参考线中文名称标注
  const geoLabels = getGeoReferenceLabelsGeoJSON();
  for (const f of geoLabels.features) {
    const id = String(f.properties?.id || '');
    const label = String(f.properties?.label || '');
    if (id && !map.hasImage(id)) {
      map.addImage(id, createTextLabelImageData(label, '#7dd3fc'), {
        pixelRatio: SPRITE_DPR,
      });
    }
  }
  if (!map.getSource('geo-lines-labels')) {
    map.addSource('geo-lines-labels', { type: 'geojson', data: geoLabels });
    map.addLayer({
      id: 'geo-lines-labels-layer',
      type: 'symbol',
      source: 'geo-lines-labels',
      layout: {
        'icon-image': ['get', 'id'],
        'icon-allow-overlap': false,
        'icon-padding': 4,
      },
    });
  }
  setVisibility(map, 'geo-lines-labels-layer', ov.geoLines);

  // 昼夜晨昏线阴影、边界线与名称标注
  const terminatorGeo = getDayNightTerminatorGeoJSON();
  if (!map.getSource('terminator')) {
    map.addSource('terminator', {
      type: 'geojson',
      data: terminatorGeo,
    });
    map.addLayer({
      id: 'terminator-fill',
      type: 'fill',
      source: 'terminator',
      paint: { 'fill-color': '#020617', 'fill-opacity': 0.34 },
    });
    map.addLayer({
      id: 'terminator-line',
      type: 'line',
      source: 'terminator',
      paint: {
        'line-color': '#f59e0b',
        'line-width': 1.5,
        'line-opacity': 0.65,
      },
    });
  }
  setVisibility(map, 'terminator-fill', ov.terminator);
  setVisibility(map, 'terminator-line', ov.terminator);

  const termLabels = getTerminatorLabelsGeoJSON();
  for (const f of termLabels.features) {
    const id = String(f.properties?.id || '');
    const label = String(f.properties?.label || '');
    if (id && !map.hasImage(id)) {
      map.addImage(id, createTextLabelImageData(label, '#fcd34d'), {
        pixelRatio: SPRITE_DPR,
      });
    }
  }
  if (!map.getSource('terminator-labels')) {
    map.addSource('terminator-labels', { type: 'geojson', data: termLabels });
    map.addLayer({
      id: 'terminator-labels-layer',
      type: 'symbol',
      source: 'terminator-labels',
      layout: {
        'icon-image': ['get', 'id'],
        'icon-allow-overlap': true,
      },
    });
  }
  setVisibility(map, 'terminator-labels-layer', ov.terminator);

  if (ov.weatherRadar && !map.getSource('rainviewer-radar')) {
    const tileUrl = await fetchRainViewerRadarTileUrl();
    if (tileUrl && map.getStyle() && !map.getSource('rainviewer-radar')) {
      map.addSource('rainviewer-radar', {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
      });
      map.addLayer({
        id: 'rainviewer-radar-layer',
        type: 'raster',
        source: 'rainviewer-radar',
        paint: { 'raster-opacity': 0.55 },
      });
    }
  }
  setVisibility(map, 'rainviewer-radar-layer', ov.weatherRadar);

  if (ov.weatherCities && !map.getSource('weather-cities')) {
    const weatherList = await fetchCitiesWeather(WORLD_CAPITALS.slice(0, 16));
    if (map.getStyle() && !map.getSource('weather-cities')) {
      const weatherGeo: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: weatherList.map((w) => {
          const spriteId = `weather-sprite-${w.city.id}`;
          if (!map.hasImage(spriteId)) {
            map.addImage(
              spriteId,
              createTextLabelImageData(`${w.city.nameZh} ${w.weather.temperature}°C`, '#7dd3fc'),
              { pixelRatio: SPRITE_DPR }
            );
          }
          return {
            type: 'Feature',
            properties: { spriteId },
            geometry: { type: 'Point', coordinates: [w.city.lng, w.city.lat] },
          };
        }),
      };
      map.addSource('weather-cities', { type: 'geojson', data: weatherGeo });
      map.addLayer({
        id: 'weather-cities-label',
        type: 'symbol',
        source: 'weather-cities',
        layout: {
          'icon-image': ['get', 'spriteId'],
          'icon-anchor': 'top',
          'icon-offset': [0, 6],
          'icon-allow-overlap': false,
        },
      });
    }
  }
  setVisibility(map, 'weather-cities-label', ov.weatherCities);
}

function syncFlagsRegionsAndCities(
  map: maplibregl.Map,
  ov: OverlayLayersState,
  isDark: boolean,
  networkMode: MapNetworkMode
) {
  // 1. 国家国旗 + 国家名（置于每个国家地图中心，全图视角清晰可见）
  registerCountryFlagSprites(map, WORLD_CAPITALS, 'country-flag', true, networkMode);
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
  for (const c of WORLD_CAPITALS) {
    const capSpriteId = `cap-name-${c.id}`;
    if (!map.hasImage(capSpriteId)) {
      map.addImage(
        capSpriteId,
        createTextLabelImageData(`★ ${c.nameZh}`, '#fde68a'),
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
        'circle-radius': 2.4,
        'circle-color': '#fde047',
        'circle-stroke-color': '#0f172a',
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
  registerCountryFlagSprites(map, WORLD_MAJOR_CITIES, 'major-city', false, networkMode);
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
        'circle-color': '#93c5fd',
        'circle-stroke-color': '#0f172a',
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

  // 国际港口（zoom >= 4.8）
  for (const port of WORLD_PORTS) {
    const id = `port-sprite-${port.id}`;
    if (!map.hasImage(id)) {
      map.addImage(id, createPortLabelImageData(port.nameZh), {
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

  // 中文省/州标签（zoom >= 3.8）
  const allSubRegions = [
    ...CHINA_PROVINCES,
    ...GLOBAL_REGIONS,
    ...US_STATES.map((s) => ({
      id: `us-${s.code.toLowerCase()}`,
      nameZh: s.nameZh,
      lat: s.lat,
      lng: s.lng,
    })),
  ];
  for (const reg of allSubRegions) {
    const id = `reg-sprite-${reg.id}-${isDark ? 'd' : 'l'}`;
    if (!map.hasImage(id)) {
      map.addImage(id, createRegionLabelImageData(reg.nameZh, isDark), {
        pixelRatio: SPRITE_DPR,
      });
    }
  }
  const regionsGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: allSubRegions.map((r) => ({
      type: 'Feature',
      properties: { spriteId: `reg-sprite-${r.id}-${isDark ? 'd' : 'l'}` },
      geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
    })),
  };
  const regSrc = map.getSource('world-regions') as maplibregl.GeoJSONSource | undefined;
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
  setVisibility(map, 'world-regions-label', ov.states || ov.flags);

  // OpenFreeMap 全球省/州、城市与城镇标签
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

function syncEntitiesAndRoutes(map: maplibregl.Map, state: MapSyncState) {
  const {
    overlays: ov,
    entities,
    selectedEntity,
    matchupOpponent,
    savedPlaces,
    showFavoritesRoute,
  } = state;

  const visibleEntities = entities.filter((e) => Boolean(ov[e.category]));

  for (const e of visibleEntities) {
    const labelSpriteId = `ent-label-${e.id}`;
    if (!map.hasImage(labelSpriteId)) {
      map.addImage(labelSpriteId, createTextLabelImageData(e.nameZh, '#f8fafc'), {
        pixelRatio: SPRITE_DPR,
      });
    }
    const badgeSpriteId = `ent-badge-${e.id}`;
    if (!map.hasImage(badgeSpriteId)) {
      map.addImage(badgeSpriteId, createShortBadgeImageData(e.shortName), {
        pixelRatio: SPRITE_DPR,
      });
    }
  }

  const entityGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: visibleEntities.map((e) => ({
      type: 'Feature',
      properties: {
        id: e.id,
        nameZh: e.nameZh,
        shortName: e.shortName,
        labelSpriteId: `ent-label-${e.id}`,
        badgeSpriteId: `ent-badge-${e.id}`,
        color: e.color,
        selected: selectedEntity?.id === e.id ? 1 : 0,
      },
      geometry: { type: 'Point', coordinates: [e.lng, e.lat] },
    })),
  };

  const entHeatSrc = map.getSource('entities-heat') as maplibregl.GeoJSONSource | undefined;
  if (entHeatSrc) {
    entHeatSrc.setData(entityGeo);
  } else {
    map.addSource('entities-heat', { type: 'geojson', data: entityGeo });
    map.addLayer({
      id: 'entities-heatmap',
      type: 'heatmap',
      source: 'entities-heat',
      paint: {
        'heatmap-weight': 1,
        'heatmap-intensity': 1.15,
        'heatmap-radius': 26,
        'heatmap-opacity': 0.6,
      },
    });
  }
  setVisibility(map, 'entities-heatmap', ov.heatmap);

  const entSrc = map.getSource('entities') as maplibregl.GeoJSONSource | undefined;
  if (entSrc) {
    entSrc.setData(entityGeo);
  } else {
    map.addSource('entities', {
      type: 'geojson',
      data: entityGeo,
      cluster: true,
      clusterMaxZoom: 8.5,
      clusterRadius: 44,
    });
    map.addLayer({
      id: 'clusters',
      type: 'circle',
      source: 'entities',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': [
          'step',
          ['get', 'point_count'],
          '#2563eb',
          10,
          '#7c3aed',
          25,
          '#ea580c',
        ],
        'circle-radius': ['step', ['get', 'point_count'], 18, 10, 23, 25, 28],
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff',
      },
    });
    if (map.getStyle()?.glyphs) {
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'entities',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
        },
        paint: { 'text-color': '#ffffff' },
      });
    }
    map.addLayer({
      id: 'unclustered-point',
      type: 'circle',
      source: 'entities',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': ['get', 'color'],
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 6, 8, 10, 12, 13],
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
      },
    });
    map.addLayer({
      id: 'unclustered-badge',
      type: 'symbol',
      source: 'entities',
      minzoom: 7.5,
      filter: ['!', ['has', 'point_count']],
      layout: { 'icon-image': ['get', 'badgeSpriteId'], 'icon-allow-overlap': true },
    });
    map.addLayer({
      id: 'unclustered-label',
      type: 'symbol',
      source: 'entities',
      minzoom: 5.2,
      filter: ['!', ['has', 'point_count']],
      layout: {
        'icon-image': ['get', 'labelSpriteId'],
        'icon-anchor': 'top',
        'icon-offset': [0, 12],
        'icon-allow-overlap': false,
      },
    });
  }

  // 体育对阵弧线
  const arcGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features:
      selectedEntity && matchupOpponent
        ? [
            createArcGeoJSON(
              [selectedEntity.lng, selectedEntity.lat],
              [matchupOpponent.lng, matchupOpponent.lat]
            ),
          ]
        : [],
  };
  const arcSrc = map.getSource('matchup-arc') as maplibregl.GeoJSONSource | undefined;
  if (arcSrc) {
    arcSrc.setData(arcGeo);
  } else {
    map.addSource('matchup-arc', { type: 'geojson', data: arcGeo });
    map.addLayer({
      id: 'matchup-arc-line',
      type: 'line',
      source: 'matchup-arc',
      paint: { 'line-color': '#f97316', 'line-width': 3.2, 'line-dasharray': [3, 2] },
    });
  }

  // 已保存地点与串联路线
  for (const p of savedPlaces) {
    const spId = `saved-label-${p.id}`;
    if (!map.hasImage(spId)) {
      map.addImage(spId, createTextLabelImageData(`★ ${p.name}`, '#fcd34d'), {
        pixelRatio: SPRITE_DPR,
      });
    }
  }
  const savedGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: savedPlaces.map((p) => ({
      type: 'Feature',
      properties: {
        name: p.name,
        labelSpriteId: `saved-label-${p.id}`,
        color: p.color || '#f59e0b',
      },
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    })),
  };
  const savedSrc = map.getSource('saved-places') as maplibregl.GeoJSONSource | undefined;
  if (savedSrc) {
    savedSrc.setData(savedGeo);
  } else {
    map.addSource('saved-places', { type: 'geojson', data: savedGeo });
    map.addLayer({
      id: 'saved-places-point',
      type: 'circle',
      source: 'saved-places',
      paint: {
        'circle-radius': 8,
        'circle-color': ['coalesce', ['get', 'color'], '#f59e0b'],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2.5,
      },
    });
    map.addLayer({
      id: 'saved-places-label',
      type: 'symbol',
      source: 'saved-places',
      layout: {
        'icon-image': ['get', 'labelSpriteId'],
        'icon-anchor': 'top',
        'icon-offset': [0, 10],
        'icon-allow-overlap': false,
      },
    });
  }

  const routeFeatures: GeoJSON.Feature[] = [];
  if (showFavoritesRoute && savedPlaces.length >= 2) {
    for (let i = 1; i < savedPlaces.length; i++) {
      routeFeatures.push(
        createArcGeoJSON(
          [savedPlaces[i - 1].lng, savedPlaces[i - 1].lat],
          [savedPlaces[i].lng, savedPlaces[i].lat]
        )
      );
    }
  }
  const routeGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: routeFeatures,
  };
  const routeSrc = map.getSource('favorites-route') as maplibregl.GeoJSONSource | undefined;
  if (routeSrc) {
    routeSrc.setData(routeGeo);
  } else {
    map.addSource('favorites-route', { type: 'geojson', data: routeGeo });
    map.addLayer({
      id: 'favorites-route-line',
      type: 'line',
      source: 'favorites-route',
      paint: { 'line-color': '#3b82f6', 'line-width': 3, 'line-dasharray': [2, 1.5] },
    });
  }
}

function syncLocationAndMeasure(map: maplibregl.Map, state: MapSyncState) {
  const { userLocation, measureMode, measurePoints } = state;

  const userGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: userLocation
      ? [
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'Point',
              coordinates: [userLocation.lng, userLocation.lat],
            },
          },
        ]
      : [],
  };
  const userSrc = map.getSource('user-location') as maplibregl.GeoJSONSource | undefined;
  if (userSrc) {
    userSrc.setData(userGeo);
  } else {
    map.addSource('user-location', { type: 'geojson', data: userGeo });
    map.addLayer({
      id: 'user-location-pulse',
      type: 'circle',
      source: 'user-location',
      paint: { 'circle-radius': 14, 'circle-color': '#3b82f6', 'circle-opacity': 0.25 },
    });
    map.addLayer({
      id: 'user-location-dot',
      type: 'circle',
      source: 'user-location',
      paint: {
        'circle-radius': 6,
        'circle-color': '#2563eb',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2.5,
      },
    });
  }

  const measureFeatures: GeoJSON.Feature[] = [];
  if (measurePoints.length >= 2) {
    measureFeatures.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: measurePoints },
    });
  }
  if (measureMode === 'area' && measurePoints.length >= 3) {
    measureFeatures.push({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [[...measurePoints, measurePoints[0]]],
      },
    });
  }
  measurePoints.forEach((p) => {
    measureFeatures.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: p },
    });
  });

  const measureGeo: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: measureFeatures,
  };
  const measureSrc = map.getSource('measure-geo') as maplibregl.GeoJSONSource | undefined;
  if (measureSrc) {
    measureSrc.setData(measureGeo);
  } else {
    map.addSource('measure-geo', { type: 'geojson', data: measureGeo });
    map.addLayer({
      id: 'measure-fill',
      type: 'fill',
      source: 'measure-geo',
      filter: ['==', '$type', 'Polygon'],
      paint: { 'fill-color': '#10b981', 'fill-opacity': 0.2 },
    });
    map.addLayer({
      id: 'measure-line',
      type: 'line',
      source: 'measure-geo',
      filter: ['==', '$type', 'LineString'],
      paint: { 'line-color': '#2563eb', 'line-width': 2.5 },
    });
    map.addLayer({
      id: 'measure-points',
      type: 'circle',
      source: 'measure-geo',
      filter: ['==', '$type', 'Point'],
      paint: {
        'circle-radius': 5,
        'circle-color': '#ffffff',
        'circle-stroke-color': '#2563eb',
        'circle-stroke-width': 2,
      },
    });
  }
}

export async function syncAllMapLayers(
  map: maplibregl.Map,
  state: MapSyncState
): Promise<void> {
  if (!map.getStyle()) return;

  const isDark =
    BASE_MAP_OPTIONS.find((b) => b.id === state.baseStyle)?.isDark ?? false;

  syncBoundariesAnd3D(map, state.baseStyle, state.overlays, isDark);
  syncFlagsRegionsAndCities(map, state.overlays, isDark, state.networkMode);
  syncEntitiesAndRoutes(map, state);
  syncLocationAndMeasure(map, state);
  await syncGeoAndWeather(map, state.overlays);
}
