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
  UserLocation,
} from '../types/map';
import { buildBaseStyleSpec } from '../map/mapStyles';
import {
  buildClickedPopupElement,
  type ClickedMapPopupData,
} from '../map/mapPopup';
import { syncAllMapLayers, type MapSyncState } from '../map/syncMapLayers';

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
  onAddMeasurePoint: (lng: number, lat: number) => void;
  onViewStateChange: (state: {
    zoom: number;
    bearing: number;
    pitch: number;
    bounds: MapBounds;
  }) => void;
}

export const UsaMap: React.FC<UsaMapProps> = ({
  baseStyle,
  networkMode,
  overlays,
  entities,
  selectedEntity,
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
  onAddMeasurePoint,
  onViewStateChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const readyRef = useRef(false);

  const syncStateRef = useRef<MapSyncState>({
    baseStyle,
    networkMode,
    overlays,
    entities,
    selectedEntity,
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
    matchupOpponent,
    savedPlaces,
    showFavoritesRoute,
    userLocation,
    measureMode,
    measurePoints,
  };

  const callbacksRef = useRef({
    onSelectEntity,
    onMapClickBlank,
    onMapContextMenu,
    onAddMeasurePoint,
    onViewStateChange,
  });
  callbacksRef.current = {
    onSelectEntity,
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

    const emitView = () => {
      const b = map.getBounds();
      callbacksRef.current.onViewStateChange({
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
        bounds: {
          north: b.getNorth(),
          south: b.getSouth(),
          east: b.getEast(),
          west: b.getWest(),
        },
      });
    };

    map.on('load', () => {
      readyRef.current = true;
      void syncAllMapLayers(map, syncStateRef.current);
      emitView();
    });

    map.on('style.load', () => {
      readyRef.current = true;
      void syncAllMapLayers(map, syncStateRef.current);
      map.once('idle', () => {
        void syncAllMapLayers(map, syncStateRef.current);
      });
    });

    map.on('zoom', emitView);
    map.on('rotate', emitView);
    map.on('pitch', emitView);
    map.on('moveend', emitView);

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

      const clusterFeatures = map.queryRenderedFeatures(e.point, {
        layers: ['clusters'],
      });
      if (clusterFeatures.length > 0) {
        const clusterId = clusterFeatures[0].properties?.cluster_id as number;
        const source = map.getSource('entities') as maplibregl.GeoJSONSource;
        const zoomTarget = await source.getClusterExpansionZoom(clusterId);
        const coords = (clusterFeatures[0].geometry as GeoJSON.Point).coordinates as [
          number,
          number,
        ];
        map.easeTo({ center: coords, zoom: zoomTarget });
        return;
      }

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

  // 同步数据与图层开关
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    void syncAllMapLayers(map, syncStateRef.current);
  }, [
    overlays,
    entities,
    selectedEntity,
    matchupOpponent,
    savedPlaces,
    showFavoritesRoute,
    userLocation,
    measureMode,
    measurePoints,
  ]);

  // 地图点击坐标气泡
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
      networkMode,
      onClose: onClosePopup,
      onSave: onSavePopupPlace,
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
  }, [clickedPopup, savedPlaces, networkMode, onClosePopup, onSavePopupPlace]);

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
