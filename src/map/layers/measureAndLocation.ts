import maplibregl from 'maplibre-gl';
import type { MeasureMode, UserLocation } from '../../types/map';

/** 同步用户定位点与测距/测面积矢量图层 */
export function syncLocationAndMeasure(
  map: maplibregl.Map,
  userLocation: UserLocation | null,
  measureMode: MeasureMode,
  measurePoints: Array<[number, number]>
) {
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
