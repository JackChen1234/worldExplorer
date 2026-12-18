import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Trophy } from 'lucide-react';
import type {
  BaseMapStyleId,
  HotspotRegion,
  LayerCategory,
  MapBounds,
  MapEntity,
  MapNetworkMode,
  MeasureMode,
  OverlayLayersState,
  ReverseLookupResult,
  SavedPlace,
  SearchPlaceResult,
  StateInfo,
  UserLocation,
} from './types/map';
import { BASE_MAP_OPTIONS, CATEGORY_META } from './data/categories';
import { MAP_ENTITIES } from './data/entities';
import { reverseLookupLocation } from './services/geocodeService';
import { fetchWeather } from './services/weatherService';
import { getUserLocation } from './services/locationService';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  UsaMap,
  type ClickedMapPopupData,
  type MapCameraCommand,
} from './components/UsaMap';
import { Sidebar } from './components/Sidebar';
import { SearchBar } from './components/SearchBar';
import { LayerPanel } from './components/LayerPanel';
import { ScoreboardPanel } from './components/ScoreboardPanel';
import { MapControls } from './components/MapControls';
import { MeasureHud } from './components/MeasureHud';
import {
  CustomMarkerModal,
  MapContextMenu,
  type MapContextMenuState,
} from './components/MapContextMenu';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';

const FAVORITES_KEY = 'world-explorer-favorites';
const LEGACY_FAVORITES_KEY = 'usa-map-favorites';
const SAVED_PLACES_KEY = 'world-explorer-saved-places';
const LEGACY_SAVED_PLACES_KEY = 'usa-map-saved-places';
const NETWORK_MODE_KEY = 'world-explorer-network-mode';
const BASE_STYLE_KEY = 'world-explorer-base-style';
const OVERLAYS_KEY = 'world-explorer-overlays';

const INITIAL_OVERLAYS: OverlayLayersState = {
  states: true,
  flags: true,
  geoLines: true,
  terminator: true,
  heatmap: false,
  weatherRadar: false,
  weatherCities: false,
  company: false,
  nba: false,
  wnba: false,
  nfl: false,
  mlb: false,
  nhl: false,
  football: false,
  cba: false,
  csl: false,
  university: false,
};

export function App() {
  const [baseStyle, setBaseStyle] = useLocalStorage<BaseMapStyleId>(
    BASE_STYLE_KEY,
    '3d-city'
  );
  const [networkMode, setNetworkMode] = useLocalStorage<MapNetworkMode>(
    NETWORK_MODE_KEY,
    'global'
  );
  const [overlays, setOverlays] = useLocalStorage<OverlayLayersState>(
    OVERLAYS_KEY,
    INITIAL_OVERLAYS
  );

  const [zoom, setZoom] = useState(2.0);
  const [bearing, setBearing] = useState(0);
  const [pitch, setPitch] = useState(28);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const blankClickAbortRef = useRef<AbortController | null>(null);

  const [selectedEntity, setSelectedEntity] = useState<MapEntity | null>(null);
  const [selectedState, setSelectedState] = useState<StateInfo | null>(null);
  const [searchedPlace, setSearchedPlace] = useState<ReverseLookupResult | null>(null);
  const [clickedPopup, setClickedPopup] = useState<ClickedMapPopupData | null>(null);

  const [matchupOpponent, setMatchupOpponent] = useState<MapEntity | null>(null);
  const [activeMatchupId, setActiveMatchupId] = useState<string | null>(null);

  const [measureMode, setMeasureMode] = useState<MeasureMode>('off');
  const [measurePoints, setMeasurePoints] = useState<Array<[number, number]>>([]);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [topRightPanel, setTopRightPanel] = useState<'none' | 'scoreboard' | 'layers'>(
    'none'
  );

  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [showFavoritesRoute, setShowFavoritesRoute] = useState(false);
  const [contextMenu, setContextMenu] = useState<MapContextMenuState | null>(null);
  const [customMarkerCoords, setCustomMarkerCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), type, text });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 2600);
    },
    []
  );

  const topRightRef = useRef<HTMLDivElement>(null);

  const isDark = useMemo(
    () => BASE_MAP_OPTIONS.find((b) => b.id === baseStyle)?.isDark ?? false,
    [baseStyle]
  );

  // 点击外部或按 Esc 自动收起右上角面板 / 退出测量模式 / 关闭右键菜单
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      setTopRightPanel('none');
      setContextMenu(null);
      setCustomMarkerCoords(null);
      if (!isTyping) {
        setMeasureMode((prev) => {
          if (prev !== 'off') setMeasurePoints([]);
          return 'off';
        });
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        topRightPanel !== 'none' &&
        topRightRef.current &&
        !topRightRef.current.contains(e.target as Node)
      ) {
        setTopRightPanel('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [topRightPanel]);

  useEffect(() => {
    return () => {
      blankClickAbortRef.current?.abort();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const [favorites, setFavorites] = useLocalStorage<string[]>(FAVORITES_KEY, [], {
    legacyKey: LEGACY_FAVORITES_KEY,
  });
  const [savedPlaces, setSavedPlaces] = useLocalStorage<SavedPlace[]>(
    SAVED_PLACES_KEY,
    [],
    { legacyKey: LEGACY_SAVED_PLACES_KEY }
  );

  const cmdIdRef = useRef(1);
  const [cameraCommand, setCameraCommand] = useState<MapCameraCommand | null>(null);

  const sendCamera = useCallback((cmd: Omit<MapCameraCommand, 'id'>) => {
    cmdIdRef.current += 1;
    setCameraCommand({ ...cmd, id: cmdIdRef.current });
  }, []);

  const countsByCategory = useMemo(() => {
    const counts: Record<LayerCategory, number> = {
      company: 0,
      nba: 0,
      wnba: 0,
      nfl: 0,
      mlb: 0,
      nhl: 0,
      football: 0,
      cba: 0,
      csl: 0,
      university: 0,
    };
    for (const e of MAP_ENTITIES) {
      counts[e.category] = (counts[e.category] || 0) + 1;
    }
    return counts;
  }, []);

  const handleSelectEntity = useCallback(
    (entity: MapEntity) => {
      setOverlays((prev) =>
        prev[entity.category] ? prev : { ...prev, [entity.category]: true }
      );
      setSelectedEntity(entity);
      setSelectedState(null);
      setSearchedPlace(null);
      setClickedPopup(null);
      setMatchupOpponent(null);
      setActiveMatchupId(null);
      setSidebarOpen(true);
      sendCamera({
        center: [entity.lng, entity.lat],
        zoom: Math.max(zoomRef.current, 13.0),
      });
    },
    [sendCamera, setOverlays]
  );

  const handleSelectState = useCallback(
    (st: StateInfo) => {
      setSelectedEntity(null);
      setSearchedPlace(null);
      setClickedPopup(null);
      setSelectedState(st);
      setSidebarOpen(true);
      sendCamera({ center: [st.lng, st.lat], zoom: 6.2 });
    },
    [sendCamera]
  );

  const handleSelectSearchPlace = useCallback(
    (place: SearchPlaceResult) => {
      setSelectedEntity(null);
      setSelectedState(null);
      setClickedPopup(null);
      setSearchedPlace({
        name: place.name,
        subtitle: place.subtitle,
        lat: place.lat,
        lng: place.lng,
        placeType: place.placeType,
      });
      setSidebarOpen(true);
      sendCamera({ center: [place.lng, place.lat], zoom: 11.5 });
    },
    [sendCamera]
  );

  const handleClosePopup = useCallback(() => {
    blankClickAbortRef.current?.abort();
    setClickedPopup(null);
  }, []);

  const handleViewStateChange = useCallback(
    (st: { zoom: number; bearing: number; pitch: number; bounds?: MapBounds }) => {
      setZoom(st.zoom);
      setBearing(st.bearing);
      setPitch(st.pitch);
      if (st.bounds) {
        setMapBounds(st.bounds);
      }
    },
    []
  );

  const handleAddMeasurePoint = useCallback((lng: number, lat: number) => {
    setMeasurePoints((prev) => [...prev, [lng, lat]]);
  }, []);

  const handleMapClickBlank = useCallback(
    async (lat: number, lng: number) => {
      blankClickAbortRef.current?.abort();
      const controller = new AbortController();
      blankClickAbortRef.current = controller;

      setContextMenu(null);
      setClickedPopup({
        lat,
        lng,
        loading: true,
        info: null,
        weather: null,
      });
      const [info, weather] = await Promise.all([
        reverseLookupLocation(lat, lng, networkMode, controller.signal),
        fetchWeather(lat, lng, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      setClickedPopup({
        lat,
        lng,
        loading: false,
        info,
        weather,
      });
    },
    [networkMode]
  );

  const handleToggleFavoriteEntity = useCallback(
    (id: string) => {
      setFavorites((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    },
    [setFavorites]
  );

  const handleSaveSearchedPlace = useCallback(
    (place: ReverseLookupResult) => {
      const id = `place-${place.lat.toFixed(4)}-${place.lng.toFixed(4)}`;
      setSavedPlaces((prev) => {
        if (prev.some((p) => p.id === id)) return prev;
        return [
          {
            id,
            name: place.name,
            subtitle: place.subtitle,
            lat: place.lat,
            lng: place.lng,
            placeType: place.placeType,
          },
          ...prev,
        ];
      });
    },
    [setSavedPlaces]
  );

  const handleCreateCustomPlace = useCallback(
    (place: SavedPlace) => {
      setSavedPlaces((prev) => [place, ...prev]);
    },
    [setSavedPlaces]
  );

  const handleUpdateSavedPlace = useCallback(
    (updated: SavedPlace) => {
      setSavedPlaces((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
    },
    [setSavedPlaces]
  );

  const handleDeleteSavedPlace = useCallback(
    (id: string) => {
      setSavedPlaces((prev) => prev.filter((p) => p.id !== id));
    },
    [setSavedPlaces]
  );

  const handleImportSavedPlaces = useCallback(
    (imported: SavedPlace[]) => {
      setSavedPlaces((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        for (const p of imported) {
          if (p?.id && typeof p.lat === 'number' && typeof p.lng === 'number') {
            map.set(p.id, p);
          }
        }
        return Array.from(map.values());
      });
    },
    [setSavedPlaces]
  );

  const enabledEntityLayerCount = useMemo(
    () =>
      (Object.keys(CATEGORY_META) as LayerCategory[]).filter((k) => overlays[k])
        .length,
    [overlays]
  );

  const viewportEntities = useMemo(() => {
    return MAP_ENTITIES.filter((e) => {
      if (!overlays[e.category]) return false;
      if (!mapBounds) return true;
      const inLat = e.lat >= mapBounds.south && e.lat <= mapBounds.north;
      const inLng =
        mapBounds.west <= mapBounds.east
          ? e.lng >= mapBounds.west && e.lng <= mapBounds.east
          : e.lng >= mapBounds.west || e.lng <= mapBounds.east;
      return inLat && inLng;
    });
  }, [mapBounds, overlays]);

  const handleToggleOverlay = useCallback(
    (key: keyof OverlayLayersState) => {
      setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
    },
    [setOverlays]
  );

  const handleSetOverlaysBatch = useCallback(
    (keys: Array<keyof OverlayLayersState>, enabled: boolean) => {
      setOverlays((prev) => {
        const next = { ...prev };
        keys.forEach((k) => {
          next[k] = enabled;
        });
        return next;
      });
    },
    [setOverlays]
  );

  const handleResetLayerDefaults = useCallback(() => {
    setBaseStyle('3d-city');
    setOverlays(INITIAL_OVERLAYS);
  }, [setBaseStyle, setOverlays]);

  const handleLocateUser = useCallback(async () => {
    setLocating(true);
    const loc = await getUserLocation();
    setLocating(false);
    if (loc) {
      setUserLocation(loc);
      sendCamera({ center: [loc.lng, loc.lat], zoom: 11.5 });
      const label =
        loc.source === 'gps'
          ? '已通过 GPS 定位到当前位置'
          : `已通过 IP 定位${loc.city ? `：${loc.city}` : ''}`;
      showToast(label, 'success');
    } else {
      showToast('定位失败，请检查定位权限或网络连接', 'error');
    }
  }, [sendCamera, showToast]);

  const handleFlyToHotspot = useCallback(
    (region: HotspotRegion) => {
      sendCamera({
        center: [region.lng, region.lat],
        zoom: region.zoom,
        pitch: region.pitch ?? 40,
        bearing: region.bearing ?? 0,
      });
    },
    [sendCamera]
  );

  const handleFlyToPreset = useCallback(
    (preset: 'global' | 'asia' | 'europe' | 'north-america') => {
      if (preset === 'global') {
        sendCamera({ center: [15, 24], zoom: 2.0, pitch: 0, bearing: 0 });
      } else if (preset === 'asia') {
        sendCamera({ center: [105, 34], zoom: 3.6, pitch: 25, bearing: 0 });
      } else if (preset === 'europe') {
        sendCamera({ center: [10, 49], zoom: 4.2, pitch: 25, bearing: 0 });
      } else {
        sendCamera({ center: [-98, 39], zoom: 3.8, pitch: 25, bearing: 0 });
      }
    },
    [sendCamera]
  );

  const topBtnClass = isDark
    ? 'border-slate-700/80 bg-slate-900/90 text-slate-100 hover:bg-slate-800/90'
    : 'border-slate-200/90 bg-white/92 text-slate-800 hover:bg-white';

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className="relative h-screen w-screen overflow-hidden select-none bg-slate-950"
    >
      {/* 底层全屏地图画布 (z-0) */}
      <UsaMap
        baseStyle={baseStyle}
        networkMode={networkMode}
        overlays={overlays}
        entities={MAP_ENTITIES}
        selectedEntity={selectedEntity}
        selectedStateName={selectedState?.nameEn ?? null}
        matchupOpponent={matchupOpponent}
        onSelectState={handleSelectState}
        savedPlaces={savedPlaces}
        showFavoritesRoute={showFavoritesRoute}
        userLocation={userLocation}
        measureMode={measureMode}
        measurePoints={measurePoints}
        cameraCommand={cameraCommand}
        clickedPopup={clickedPopup}
        onClosePopup={handleClosePopup}
        onSavePopupPlace={handleSaveSearchedPlace}
        onMapClickBlank={handleMapClickBlank}
        onMapContextMenu={setContextMenu}
        onSelectEntity={handleSelectEntity}
        onAddMeasurePoint={handleAddMeasurePoint}
        onViewStateChange={handleViewStateChange}
      />

      {/* 左上搜索栏 (z-30, 桌面端 w-[388px], 移动端 w-[calc(100vw-8.5rem)]) */}
      <div className="fixed left-4 top-4 z-30 w-[calc(100vw-8.5rem)] sm:w-[388px]">
        <SearchBar
          isDark={isDark}
          networkMode={networkMode}
          entities={MAP_ENTITIES}
          onSelectEntity={handleSelectEntity}
          onSelectState={handleSelectState}
          onSelectPlace={handleSelectSearchPlace}
        />
      </div>

      {/* 右上角工具栏与互斥下拉面板 (z-30) */}
      <div
        ref={topRightRef}
        className="fixed right-4 top-4 z-30 flex flex-col items-end gap-2"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setNetworkMode((m) => (m === 'global' ? 'cn' : 'global'))
            }
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
              networkMode === 'cn'
                ? 'border-emerald-500/70 bg-emerald-600 text-white'
                : topBtnClass
            }`}
            title="切换地图网络与提供商方案（全球原版 / 国内高德极速）"
          >
            <span>{networkMode === 'cn' ? '国内极速' : '全球原版'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setTopRightPanel((p) => (p === 'scoreboard' ? 'none' : 'scoreboard'))
            }
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
              topRightPanel === 'scoreboard'
                ? 'border-blue-500 bg-blue-600 text-white'
                : topBtnClass
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">赛程与排名</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setTopRightPanel((p) => (p === 'layers' ? 'none' : 'layers'))
            }
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
              topRightPanel === 'layers'
                ? 'border-blue-500 bg-blue-600 text-white'
                : topBtnClass
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>图层</span>
            {enabledEntityLayerCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  topRightPanel === 'layers'
                    ? 'bg-white/25 text-white'
                    : 'bg-blue-600 text-white'
                }`}
              >
                {enabledEntityLayerCount}
              </span>
            )}
          </button>
        </div>

        {topRightPanel === 'layers' && (
          <LayerPanel
            isDark={isDark}
            onClose={() => setTopRightPanel('none')}
            networkMode={networkMode}
            onNetworkModeChange={setNetworkMode}
            baseStyle={baseStyle}
            onBaseStyleChange={setBaseStyle}
            overlays={overlays}
            onToggleOverlay={handleToggleOverlay}
            onSetOverlaysBatch={handleSetOverlaysBatch}
            onResetDefaults={handleResetLayerDefaults}
            countsByCategory={countsByCategory}
          />
        )}

        {topRightPanel === 'scoreboard' && (
          <ScoreboardPanel
            isDark={isDark}
            onClose={() => setTopRightPanel('none')}
            allEntities={MAP_ENTITIES}
            onSelectEntity={handleSelectEntity}
          />
        )}
      </div>

      {/* 左侧边栏 (z-20, top-[68px] 严格对齐 SearchBar 下方) */}
      <Sidebar
        isDark={isDark}
        open={sidebarOpen}
        onToggleOpen={() => setSidebarOpen((v) => !v)}
        allEntities={MAP_ENTITIES}
        viewportEntities={viewportEntities}
        enabledEntityLayerCount={enabledEntityLayerCount}
        onOpenLayersPanel={() => setTopRightPanel('layers')}
        selectedEntity={selectedEntity}
        matchupOpponent={matchupOpponent}
        selectedState={selectedState}
        searchedPlace={searchedPlace}
        favorites={favorites}
        savedPlaces={savedPlaces}
        showFavoritesRoute={showFavoritesRoute}
        activeMatchupId={activeMatchupId}
        onToggleFavoriteEntity={handleToggleFavoriteEntity}
        onSaveSearchedPlace={handleSaveSearchedPlace}
        onUpdateSavedPlace={handleUpdateSavedPlace}
        onDeleteSavedPlace={handleDeleteSavedPlace}
        onImportSavedPlaces={handleImportSavedPlaces}
        onToggleFavoritesRoute={() => setShowFavoritesRoute((v) => !v)}
        onSelectEntity={handleSelectEntity}
        onFlyToHotspot={handleFlyToHotspot}
        onFlyToCoords={(lat, lng, z) =>
          sendCamera({ center: [lng, lat], zoom: z ?? 11 })
        }
        onSelectMatchupOpponent={(gameId, opp) => {
          setActiveMatchupId(gameId || null);
          setMatchupOpponent(opp);
        }}
      />

      {/* 右下地图控件 (z-20) */}
      <div className="fixed bottom-5 right-4 z-20 flex flex-col items-end gap-2.5">
        <MapControls
          isDark={isDark}
          zoom={zoom}
          pitch={pitch}
          bearing={bearing}
          measureMode={measureMode}
          locating={locating}
          onZoomIn={() => sendCamera({ zoomDelta: 1 })}
          onZoomOut={() => sendCamera({ zoomDelta: -1 })}
          onResetGlobal={() => handleFlyToPreset('global')}
          onResetNorth={() => sendCamera({ bearing: 0 })}
          onToggle3DPitch={() => sendCamera({ pitch: pitch > 10 ? 0 : 55 })}
          onLocateUser={handleLocateUser}
          onMeasureModeChange={(mode) => {
            setMeasureMode(mode);
            if (mode === 'off') setMeasurePoints([]);
          }}
          onFlyToPreset={handleFlyToPreset}
        />
      </div>

      {/* 底部居中测量条 (z-30) */}
      <MeasureHud
        isDark={isDark}
        mode={measureMode}
        points={measurePoints}
        userLocation={userLocation}
        onChangeMode={(nextMode) => setMeasureMode(nextMode)}
        onUndo={() => setMeasurePoints((prev) => prev.slice(0, -1))}
        onClear={() => setMeasurePoints([])}
        onExit={() => {
          setMeasureMode('off');
          setMeasurePoints([]);
        }}
      />

      {/* 地图右键快捷菜单与自定义标点弹窗 */}
      <MapContextMenu
        isDark={isDark}
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        onStartCustomMarker={(lat, lng) => setCustomMarkerCoords({ lat, lng })}
        onStartMeasureDistance={(lat, lng) => {
          setMeasureMode('distance');
          setMeasurePoints([[lng, lat]]);
        }}
        onStartMeasureArea={(lat, lng) => {
          setMeasureMode('area');
          setMeasurePoints([[lng, lat]]);
        }}
        onInspectLocation={(lat, lng) => {
          void handleMapClickBlank(lat, lng);
        }}
        onCopyCoords={(lat, lng) => {
          const text = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          if (navigator.clipboard?.writeText) {
            navigator.clipboard
              .writeText(text)
              .then(() => showToast(`已复制经纬度：${text}`, 'success'))
              .catch(() => showToast('复制失败，请检查剪贴板权限', 'error'));
          } else {
            showToast('当前环境不支持自动复制到剪贴板', 'error');
          }
        }}
      />

      <CustomMarkerModal
        isDark={isDark}
        coords={customMarkerCoords}
        onClose={() => setCustomMarkerCoords(null)}
        onSave={(place) => {
          handleCreateCustomPlace(place);
          showToast(`已保存标点：${place.name}`, 'success');
        }}
      />

      <ToastBanner isDark={isDark} toast={toast} />
    </div>
  );
}

export default App;
