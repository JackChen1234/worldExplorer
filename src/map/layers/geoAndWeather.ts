import maplibregl from 'maplibre-gl';
import type { OverlayLayersState } from '../../types/map';
import { WORLD_CAPITALS } from '../../data/worldCapitals';
import {
  getDayNightTerminatorGeoJSON,
  getGeoReferenceLabelsGeoJSON,
  getGeoReferenceLinesGeoJSON,
  getTerminatorLabelsGeoJSON,
} from '../../utils/geo';
import {
  fetchCitiesWeather,
  fetchRainViewerRadarTileUrl,
} from '../../services/weatherService';
import { SPRITE_DPR, createTextLabelImageData } from '../../utils/mapSprites';
import { setVisibility } from './shared';

const TERMINATOR_REFRESH_MS = 5 * 60 * 1000;
const terminatorUpdatedAtMap = new WeakMap<maplibregl.Map, number>();

let radarLoading = false;
let weatherCitiesLoading = false;

/** 同步经纬参考线、昼夜晨昏线、实时降水雷达与全球城市天气图层 */
export async function syncGeoAndWeather(
  map: maplibregl.Map,
  ov: OverlayLayersState,
  isDark = false
) {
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
        'line-color': isDark ? '#38bdf8' : '#0284c7',
        'line-width': 0.9,
        'line-dasharray': [5, 5],
        'line-opacity': isDark ? 0.42 : 0.3,
      },
    });
  }
  setVisibility(map, 'geo-lines-layer', ov.geoLines);

  // 经纬参考线中文名称标注
  if (!map.getSource('geo-lines-labels')) {
    const geoLabels = getGeoReferenceLabelsGeoJSON();
    const geoLabelColor = isDark ? '#7dd3fc' : '#0369a1';
    for (const f of geoLabels.features) {
      const id = String(f.properties?.id || '');
      const label = String(f.properties?.label || '');
      if (id && !map.hasImage(id)) {
        map.addImage(id, createTextLabelImageData(label, geoLabelColor, isDark), {
          pixelRatio: SPRITE_DPR,
        });
      }
    }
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

  // 昼夜晨昏线：仅在首次创建或距离上次更新超过 5 分钟时重算并刷新，避免无效三角计算
  const now = Date.now();
  const termSrc = map.getSource('terminator') as maplibregl.GeoJSONSource | undefined;
  const termLabelsSrc = map.getSource('terminator-labels') as
    | maplibregl.GeoJSONSource
    | undefined;
  const lastUpdated = terminatorUpdatedAtMap.get(map) ?? 0;
  const needsTerminatorUpdate = !termSrc || now - lastUpdated >= TERMINATOR_REFRESH_MS;

  if (needsTerminatorUpdate) {
    const terminatorGeo = getDayNightTerminatorGeoJSON();
    if (termSrc) {
      termSrc.setData(terminatorGeo);
    } else {
      map.addSource('terminator', { type: 'geojson', data: terminatorGeo });
      map.addLayer({
        id: 'terminator-fill',
        type: 'fill',
        source: 'terminator',
        paint: {
          'fill-color': '#0f172a',
          'fill-opacity': isDark ? 0.34 : 0.2,
        },
      });
      map.addLayer({
        id: 'terminator-line',
        type: 'line',
        source: 'terminator',
        paint: {
          'line-color': isDark ? '#f59e0b' : '#d97706',
          'line-width': 1.4,
          'line-opacity': isDark ? 0.65 : 0.55,
        },
      });
    }

    const termLabels = getTerminatorLabelsGeoJSON();
    const termLabelColor = isDark ? '#fcd34d' : '#b45309';
    for (const f of termLabels.features) {
      const id = String(f.properties?.id || '');
      const label = String(f.properties?.label || '');
      if (id && !map.hasImage(id)) {
        map.addImage(id, createTextLabelImageData(label, termLabelColor, isDark), {
          pixelRatio: SPRITE_DPR,
        });
      }
    }
    if (termLabelsSrc) {
      termLabelsSrc.setData(termLabels);
    } else {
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
    terminatorUpdatedAtMap.set(map, now);
  }
  setVisibility(map, 'terminator-fill', ov.terminator);
  setVisibility(map, 'terminator-line', ov.terminator);
  setVisibility(map, 'terminator-labels-layer', ov.terminator);

  if (ov.weatherRadar && !map.getSource('rainviewer-radar') && !radarLoading) {
    radarLoading = true;
    try {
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
    } finally {
      radarLoading = false;
    }
  }
  setVisibility(map, 'rainviewer-radar-layer', ov.weatherRadar);

  if (ov.weatherCities && !map.getSource('weather-cities') && !weatherCitiesLoading) {
    weatherCitiesLoading = true;
    try {
      const weatherList = await fetchCitiesWeather(WORLD_CAPITALS.slice(0, 16));
      if (map.getStyle() && !map.getSource('weather-cities')) {
        const weatherColor = isDark ? '#7dd3fc' : '#0369a1';
        const weatherGeo: GeoJSON.FeatureCollection = {
          type: 'FeatureCollection',
          features: weatherList.map((w) => {
            const spriteId = `weather-sprite-${w.city.id}`;
            if (!map.hasImage(spriteId)) {
              map.addImage(
                spriteId,
                createTextLabelImageData(`${w.city.nameZh} ${w.weather.temperature}°C`, weatherColor, isDark),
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
    } finally {
      weatherCitiesLoading = false;
    }
  }
  setVisibility(map, 'weather-cities-label', ov.weatherCities);
}
