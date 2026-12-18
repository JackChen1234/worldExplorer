import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type {
  BaseMapStyleId,
  MapBounds,
  MapEntity,
  MapNetworkMode,
  MeasureMode,
  OverlayLayersState,
  ReverseLookupResult,
  SavedPlace,
  StateInfo,
  UserLocation,
} from '../types/map';
import { BASE_MAP_OPTIONS } from '../data/categories';
import { US_STATES } from '../data/states';
import { buildBaseStyleSpec } from '../map/mapStyles';
import {
  buildClickedPopupElement,
  type ClickedMapPopupData,
} from '../map/mapPopup';
import {
  syncAllMapLayers,
  syncBoundariesAnd3D,
  syncEntitiesAndMatchup,
  syncFlagsRegionsAndCities,
  syncGeoAndWeather,
  syncLocationAndMeasure,
  syncSavedPlacesAndRoute,
  type MapSyncState,
} from '../map/syncMapLayers';
import { SPRITE_DPR, createClusterCountImageData } from '../utils/mapSprites';

export type { ClickedMapPopupData };

export interface MapCameraCommand {
  id: number;
  center?: [number, number];
  zoom?: number;
  pitch?: number;
  bearing?: number;
  zoomDelta?: number;
}

interface UsaMapProps {
  baseStyle: BaseMapStyleId;
  networkMode: MapNetworkMode;
  overlays: OverlayLayersState;
  entities: MapEntity[];
  selectedEntity: MapEntity | null;
  selectedStateName?: string | null;
  matchupOpponent: MapEntity | null;
  savedPlaces: SavedPlace[];
  showFavoritesRoute: boolean;
  userLocation: UserLocation | null;
  measureMode: MeasureMode;
  measurePoints: Array<[number, number]>;
  cameraCommand: MapCameraCommand | null;
  clickedPopup: ClickedMapPopupData | null;
  onClosePopup: () => void;
  onSavePopupPlace: (info: ReverseLookupResult) => void;
  onMapClickBlank: (lat: number, lng: number) => void;
  onMapContextMenu?: (payload: {
    x: number;
    y: number;
    lat: number;
    lng: number;
  }) => void;
  onSelectEntity: (entity: MapEntity) => void;
  onSelectState?: (state: StateInfo) => void;
  onAddMeasurePoint: (lng: number, lat: number) => void;
  onViewStateChange: (state: {
    zoom: number;
    bearing: number;
    pitch: number;
    bounds?: MapBounds;
  }) => void;
}

export const UsaMap: React.FC<UsaMapProps> = ({
  baseStyle,
  networkMode,
  overlays,
  entities,
  selectedEntity,
  selectedStateName = null,
  matchupOpponent,
  savedPlaces,
  showFavoritesRoute,
  userLocation,
  measureMode,
  measurePoints,
  cameraCommand,
  clickedPopup,
  onClosePopup,
  onSavePopupPlace,
  onMapClickBlank,
  onMapContextMenu,
  onSelectEntity,
  onSelectState,
  onAddMeasurePoint,
  onViewStateChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const readyRef = useRef(false);

  const isDark =
    BASE_MAP_OPTIONS.find((b) => b.id === baseStyle)?.isDark ?? false;

  const syncStateRef = useRef<MapSyncState>({
    baseStyle,
    networkMode,
    overlays,
    entities,
    selectedEntity,
    selectedStateName,
    matchupOpponent,
    savedPlaces,
    showFavoritesRoute,
    userLocation,
    measureMode,
    measurePoints,
  });
  syncStateRef.current = {
    baseStyle,
    networkMode,
    overlays,
    entities,
    selectedEntity,
    selectedStateName,
    matchupOpponent,
    savedPlaces,
    showFavoritesRoute,
    userLocation,
    measureMode,
    measurePoints,
  };

  const callbacksRef = useRef({
    onClosePopup,
    onSavePopupPlace,
    onSelectEntity,
    onSelectState,
    onMapClickBlank,
    onMapContextMenu,
    onAddMeasurePoint,
    onViewStateChange,
  });
  callbacksRef.current = {
    onClosePopup,
    onSavePopupPlace,
    onSelectEntity,
    onSelectState,
    onMapClickBlank,
    onMapContextMenu,
    onAddMeasurePoint,
    onViewStateChange,
  };

  // 初始化地图实例
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBaseStyleSpec(baseStyle, networkMode),
      center: [15, 24],
      zoom: 2.0,
      minZoom: 1.0,
      maxZoom: 20,
      maxPitch: 60,
      pitch: baseStyle === '3d-city' ? 28 : 0,
      bearing: 0,
      scrollZoom: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
      dragRotate: true,
    });

    map.addControl(
      new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }),
      'bottom-left'
    );

    mapRef.current = map;

    let rafId: number | null = null;
    const emitView = (includeBounds: boolean) => {
      const payload: {
        zoom: number;
        bearing: number;
        pitch: number;
        bounds?: MapBounds;
      } = {
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      };
      if (includeBounds) {
        const b = map.getBounds();
        payload.bounds = {
          north: b.getNorth(),
          south: b.getSouth(),
          east: b.getEast(),
          west: b.getWest(),
        };
      }
      callbacksRef.current.onViewStateChange(payload);
    };

    // 缩放/旋转/倾斜期间通过 rAF 节流仅更新相机数值，moveend 时再更新视口 bounds 避免高频重过滤
    const emitViewThrottled = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        emitView(false);
      });
    };

    const emitViewWithBounds = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      emitView(true);
    };

    // 国内底图无外部 glyphs 字体源，按需动态生成聚合圆圈内的数字 Sprite
    map.on('styleimagemissing', (e) => {
      if (e.id.startsWith('cluster-cnt-') && !map.hasImage(e.id)) {
        const countText = e.id.slice('cluster-cnt-'.length);
        map.addImage(e.id, createClusterCountImageData(countText), {
          pixelRatio: SPRITE_DPR,
        });
      }
    });

    map.on('load', () => {
      emitViewWithBounds();
    });

    map.on('style.load', () => {
      readyRef.current = true;
      void syncAllMapLayers(map, syncStateRef.current);
    });

    map.on('zoom', emitViewThrottled);
    map.on('rotate', emitViewThrottled);
    map.on('pitch', emitViewThrottled);
    map.on('moveend', emitViewWithBounds);

    const setPointer = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const resetCursor = () => {
      map.getCanvas().style.cursor =
        syncStateRef.current.measureMode !== 'off' ? 'crosshair' : '';
    };

    map.on('mouseenter', 'unclustered-point', setPointer);
    map.on('mouseleave', 'unclustered-point', resetCursor);
    map.on('mouseenter', 'clusters', setPointer);
    map.on('mouseleave', 'clusters', resetCursor);

    map.on('click', async (e) => {
      if (syncStateRef.current.measureMode !== 'off') {
        callbacksRef.current.onAddMeasurePoint(e.lngLat.lng, e.lngLat.lat);
        return;
      }

      if (map.getLayer('clusters')) {
        const clusterFeatures = map.queryRenderedFeatures(e.point, {
          layers: ['clusters'],
        });
        if (clusterFeatures.length > 0) {
          const clusterId = clusterFeatures[0].properties?.cluster_id as number;
          const source = map.getSource('entities') as
            | maplibregl.GeoJSONSource
            | undefined;
          if (source && typeof clusterId === 'number') {
            try {
              const zoomTarget = await source.getClusterExpansionZoom(clusterId);
              const coords = (clusterFeatures[0].geometry as GeoJSON.Point)
                .coordinates as [number, number];
              map.easeTo({ center: coords, zoom: zoomTarget });
            } catch {
              // 聚合源在底图切换瞬间可能已卸载，忽略异常
            }
          }
          return;
        }
      }

      if (map.getLayer('unclustered-point')) {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ['unclustered-point'],
        });
        if (features.length > 0) {
          const clickedId = features[0].properties?.id as string | undefined;
          const entity = syncStateRef.current.entities.find(
            (item) => item.id === clickedId
          );
          if (entity) {
            callbacksRef.current.onSelectEntity(entity);
            return;
          }
        }
      }

      if (
        syncStateRef.current.overlays.states &&
        map.getZoom() < 9 &&
        map.getLayer('us-states-fill') &&
        callbacksRef.current.onSelectState
      ) {
        const stateFeatures = map.queryRenderedFeatures(e.point, {
          layers: ['us-states-fill'],
        });
        const stateName = stateFeatures[0]?.properties?.name as string | undefined;
        if (stateName) {
          const matchedState = US_STATES.find((s) => s.nameEn === stateName);
          if (matchedState) {
            callbacksRef.current.onSelectState(matchedState);
            return;
          }
        }
      }

      callbacksRef.current.onMapClickBlank(e.lngLat.lat, e.lngLat.lng);
    });

    map.on('contextmenu', (e) => {
      e.preventDefault();
      callbacksRef.current.onMapContextMenu?.({
        x: e.originalEvent.clientX,
        y: e.originalEvent.clientY,
        lat: e.lngLat.lat,
        lng: e.lngLat.lng,
      });
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      readyRef.current = false;
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 底图风格与网络模式切换
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    // 切换底图会清空全部自定义图层，先标记未就绪，等待 style.load 后统一幂等重建
    readyRef.current = false;
    syncStateRef.current.baseStyle = baseStyle;
    syncStateRef.current.networkMode = networkMode;
    map.setStyle(buildBaseStyleSpec(baseStyle, networkMode));
    if (baseStyle === '3d-city') {
      map.easeTo({ pitch: 35, duration: 500 });
    }
  }, [baseStyle, networkMode]);

  // 光标联动测量模式
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = measureMode !== 'off' ? 'crosshair' : '';
  }, [measureMode]);

  // 1. 边界、3D 建筑、国旗与省州标签按需同步
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !map.getStyle()) return;
    syncBoundariesAnd3D(map, baseStyle, overlays, isDark, selectedStateName);
    syncFlagsRegionsAndCities(map, overlays, isDark, networkMode);
  }, [overlays.states, overlays.flags, baseStyle, isDark, networkMode, selectedStateName]);

  // 2. 经纬线、昼夜晨昏线与气象雷达/城市天气按需同步
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !map.getStyle()) return;
    void syncGeoAndWeather(map, overlays, isDark);
  }, [
    overlays.geoLines,
    overlays.terminator,
    overlays.weatherRadar,
    overlays.weatherCities,
    isDark,
  ]);

  // 3. 实体聚合、热力图与对阵弧线按需同步（仅在实体相关开关或选中项变化时重建）
  const entityOverlaySig = [
    overlays.heatmap,
    overlays.company,
    overlays.nba,
    overlays.wnba,
    overlays.nfl,
    overlays.mlb,
    overlays.nhl,
    overlays.football,
    overlays.cba,
    overlays.csl,
    overlays.university,
  ].join(',');

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !map.getStyle()) return;
    syncEntitiesAndMatchup(
      map,
      syncStateRef.current.overlays,
      entities,
      selectedEntity,
      matchupOpponent,
      isDark
    );
  }, [entityOverlaySig, entities, selectedEntity, matchupOpponent, isDark]);

  // 4. 收藏标点与串联路线按需同步
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !map.getStyle()) return;
    syncSavedPlacesAndRoute(map, savedPlaces, showFavoritesRoute, isDark);
  }, [savedPlaces, showFavoritesRoute, isDark]);

  // 5. 用户定位与测距/测面按需同步
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !map.getStyle()) return;
    syncLocationAndMeasure(map, userLocation, measureMode, measurePoints);
  }, [userLocation, measureMode, measurePoints]);

  // 地图点击坐标气泡（回调通过 callbacksRef 读取，避免父组件重渲染导致气泡反复销毁重建）
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!clickedPopup) {
      popupRef.current?.remove();
      popupRef.current = null;
      return;
    }

    const isSaved = savedPlaces.some(
      (p) =>
        Math.abs(p.lat - clickedPopup.lat) < 0.0005 &&
        Math.abs(p.lng - clickedPopup.lng) < 0.0005
    );

    const content = buildClickedPopupElement({
      popupData: clickedPopup,
      isSaved,
      isDark,
      networkMode,
      onClose: () => callbacksRef.current.onClosePopup(),
      onSave: (info) => callbacksRef.current.onSavePopupPlace(info),
    });

    popupRef.current?.remove();
    popupRef.current = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 10,
    })
      .setLngLat([clickedPopup.lng, clickedPopup.lat])
      .setDOMContent(content)
      .addTo(map);
  }, [clickedPopup, savedPlaces, networkMode, isDark]);

  // 相机飞跃指令
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraCommand) return;

    if (typeof cameraCommand.zoomDelta === 'number') {
      const targetZoom = Math.min(
        20,
        Math.max(1.0, map.getZoom() + cameraCommand.zoomDelta)
      );
      map.easeTo({ zoom: targetZoom, duration: 280 });
      return;
    }

    map.flyTo({
      center: cameraCommand.center ?? map.getCenter(),
      zoom:
        typeof cameraCommand.zoom === 'number'
          ? Math.min(20, Math.max(1.0, cameraCommand.zoom))
          : map.getZoom(),
      pitch: cameraCommand.pitch ?? map.getPitch(),
      bearing: cameraCommand.bearing ?? map.getBearing(),
      duration: 850,
      essential: true,
    });
  }, [cameraCommand]);

  return <div ref={containerRef} className="z-0 h-full w-full" />;
};
