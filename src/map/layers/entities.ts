import maplibregl from 'maplibre-gl';
import type { MapEntity, OverlayLayersState, SavedPlace } from '../../types/map';
import { createArcGeoJSON } from '../../utils/geo';
import {
  SPRITE_DPR,
  createShortBadgeImageData,
  createTextLabelImageData,
} from '../../utils/mapSprites';
import { setVisibility } from './shared';

/** 同步企业/高校/体育实体聚合点、热力图与对阵大圆弧线 */
export function syncEntitiesAndMatchup(
  map: maplibregl.Map,
  ov: OverlayLayersState,
  entities: MapEntity[],
  selectedEntity: MapEntity | null,
  matchupOpponent: MapEntity | null,
  isDark = false
) {
  const visibleEntities = entities.filter((e) => Boolean(ov[e.category]));
  const entityLabelColor = isDark ? '#f8fafc' : '#0f172a';

  for (const e of visibleEntities) {
    const labelSpriteId = `ent-label-${e.id}`;
    if (!map.hasImage(labelSpriteId)) {
      map.addImage(
        labelSpriteId,
        createTextLabelImageData(e.nameZh, entityLabelColor, isDark),
        { pixelRatio: SPRITE_DPR }
      );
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
    } else {
      // 国内高德底图无外部 glyphs 字体源，通过 styleimagemissing 动态生成聚合数字 Sprite
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'entities',
        filter: ['has', 'point_count'],
        layout: {
          'icon-image': ['concat', 'cluster-cnt-', ['get', 'point_count_abbreviated']],
          'icon-allow-overlap': true,
        },
      });
    }
    map.addLayer({
      id: 'unclustered-point',
      type: 'circle',
      source: 'entities',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': ['get', 'color'],
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4,
          ['case', ['==', ['get', 'selected'], 1], 9, 6],
          8,
          ['case', ['==', ['get', 'selected'], 1], 13, 10],
          12,
          ['case', ['==', ['get', 'selected'], 1], 16, 13],
        ],
        'circle-stroke-width': ['case', ['==', ['get', 'selected'], 1], 3.5, 2.5],
        'circle-stroke-color': ['case', ['==', ['get', 'selected'], 1], '#fbbf24', '#ffffff'],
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
}

/** 同步用户收藏/自定义标点与串联大圆路线（独立于实体聚合，避免编辑标点触发全量重聚合） */
export function syncSavedPlacesAndRoute(
  map: maplibregl.Map,
  savedPlaces: SavedPlace[],
  showFavoritesRoute: boolean,
  isDark = false
) {
  const savedLabelColor = isDark ? '#fcd34d' : '#b45309';
  // spriteId 包含名称，重命名后自动生成新尺寸标签避免残留旧文本
  for (const p of savedPlaces) {
    const spId = `saved-label-${p.id}-${p.name}`;
    if (!map.hasImage(spId)) {
      map.addImage(spId, createTextLabelImageData(`★ ${p.name}`, savedLabelColor, isDark), {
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
        labelSpriteId: `saved-label-${p.id}-${p.name}`,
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
