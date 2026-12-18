import maplibregl from 'maplibre-gl';
import type { BaseMapStyleId, OverlayLayersState } from '../../types/map';
import {
  getUsStatesGeoJSON,
  getWorldCountriesGeoJSON,
  getWorldOutlineGeoJSON,
} from '../../utils/geo';
import { setVisibility } from './shared';

/** 同步 3D 建筑白模与大洲/国家/美国州边界及州选中高亮图层 */
export function syncBoundariesAnd3D(
  map: maplibregl.Map,
  baseStyle: BaseMapStyleId,
  ov: OverlayLayersState,
  isDark: boolean,
  selectedStateName: string | null = null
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

  const highlightFilter: maplibregl.FilterSpecification = [
    '==',
    ['get', 'name'],
    selectedStateName ?? '',
  ];

  if (!map.getSource('us-states')) {
    map.addSource('us-states', { type: 'geojson', data: getUsStatesGeoJSON() });
    // 透明填充层用于中低缩放级别下拾取点击的美国州
    map.addLayer({
      id: 'us-states-fill',
      type: 'fill',
      source: 'us-states',
      paint: {
        'fill-color': '#38bdf8',
        'fill-opacity': 0,
      },
    });
    map.addLayer({
      id: 'us-states-highlight',
      type: 'fill',
      source: 'us-states',
      filter: highlightFilter,
      paint: {
        'fill-color': isDark ? '#38bdf8' : '#2563eb',
        'fill-opacity': isDark ? 0.22 : 0.16,
      },
    });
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
    map.addLayer({
      id: 'us-states-highlight-line',
      type: 'line',
      source: 'us-states',
      filter: highlightFilter,
      paint: {
        'line-color': isDark ? '#38bdf8' : '#2563eb',
        'line-width': 2.2,
        'line-opacity': 0.9,
      },
    });
  } else {
    if (map.getLayer('us-states-highlight')) {
      map.setFilter('us-states-highlight', highlightFilter);
      map.setPaintProperty(
        'us-states-highlight',
        'fill-color',
        isDark ? '#38bdf8' : '#2563eb'
      );
      map.setPaintProperty(
        'us-states-highlight',
        'fill-opacity',
        isDark ? 0.22 : 0.16
      );
    }
    if (map.getLayer('us-states-highlight-line')) {
      map.setFilter('us-states-highlight-line', highlightFilter);
      map.setPaintProperty(
        'us-states-highlight-line',
        'line-color',
        isDark ? '#38bdf8' : '#2563eb'
      );
    }
  }

  setVisibility(map, 'us-states-fill', ov.states);
  setVisibility(map, 'us-states-highlight', ov.states);
  setVisibility(map, 'us-states-line', ov.states);
  setVisibility(map, 'us-states-highlight-line', ov.states);
}
