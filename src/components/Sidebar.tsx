import React, { useEffect, useState } from 'react';
import { Compass, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type {
  HotspotRegion,
  MapEntity,
  ReverseLookupResult,
  SavedPlace,
  StateInfo,
  WeatherInfo,
} from '../types/map';
import { fetchWeather } from '../services/weatherService';
import { getStateLocalTime } from '../utils/timezone';
import { EntityDetailSection } from './sidebar/EntityDetailSection';
import { PlaceAndStateDetail } from './sidebar/PlaceAndStateDetail';
import { ExploreOverviewSection } from './sidebar/ExploreOverviewSection';
import { FavoritesTab } from './sidebar/FavoritesTab';

interface SidebarProps {
  isDark: boolean;
  open: boolean;
  onToggleOpen: () => void;
  allEntities: MapEntity[];
  viewportEntities: MapEntity[];
  enabledEntityLayerCount: number;
  onOpenLayersPanel: () => void;
  selectedEntity: MapEntity | null;
  matchupOpponent: MapEntity | null;
  selectedState: StateInfo | null;
  searchedPlace: ReverseLookupResult | null;
  favorites: string[];
  savedPlaces: SavedPlace[];
  showFavoritesRoute: boolean;
  activeMatchupId: string | null;
  onToggleFavoriteEntity: (id: string) => void;
  onSaveSearchedPlace: (place: ReverseLookupResult) => void;
  onUpdateSavedPlace: (place: SavedPlace) => void;
  onDeleteSavedPlace: (id: string) => void;
  onImportSavedPlaces: (places: SavedPlace[]) => void;
  onToggleFavoritesRoute: () => void;
  onSelectEntity: (entity: MapEntity) => void;
  onFlyToHotspot: (region: HotspotRegion) => void;
  onFlyToCoords: (lat: number, lng: number, zoom?: number) => void;
  onSelectMatchupOpponent: (gameId: string, opponent: MapEntity | null) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isDark,
  open,
  onToggleOpen,
  allEntities,
  viewportEntities,
  enabledEntityLayerCount,
  onOpenLayersPanel,
  selectedEntity,
  matchupOpponent,
  selectedState,
  searchedPlace,
  favorites,
  savedPlaces,
  showFavoritesRoute,
  activeMatchupId,
  onToggleFavoriteEntity,
  onSaveSearchedPlace,
  onUpdateSavedPlace,
  onDeleteSavedPlace,
  onImportSavedPlaces,
  onToggleFavoritesRoute,
  onSelectEntity,
  onFlyToHotspot,
  onFlyToCoords,
  onSelectMatchupOpponent,
}) => {
  const [tab, setTab] = useState<'explore' | 'saved'>('explore');
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [opponentWeather, setOpponentWeather] = useState<WeatherInfo | null>(null);

  const targetCoords = selectedEntity
    ? { lat: selectedEntity.lat, lng: selectedEntity.lng }
    : searchedPlace
      ? { lat: searchedPlace.lat, lng: searchedPlace.lng }
      : selectedState
        ? { lat: selectedState.lat, lng: selectedState.lng }
        : null;

  useEffect(() => {
    if (!targetCoords) {
      setWeather(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    fetchWeather(targetCoords.lat, targetCoords.lng, controller.signal).then((w) => {
      if (!cancelled) setWeather(w);
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [targetCoords?.lat, targetCoords?.lng]);

  useEffect(() => {
    if (selectedEntity || selectedState || searchedPlace) {
      setTab('explore');
    }
  }, [selectedEntity, selectedState, searchedPlace]);

  useEffect(() => {
    if (!matchupOpponent) {
      setOpponentWeather(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    setOpponentWeather(null);
    fetchWeather(matchupOpponent.lat, matchupOpponent.lng, controller.signal).then((res) => {
      if (!cancelled) setOpponentWeather(res);
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [matchupOpponent]);

  const panelClass = isDark
    ? 'border-slate-700/80 bg-slate-900/94 text-slate-100'
    : 'border-slate-200/90 bg-white/94 text-slate-800';

  const subCardClass = isDark
    ? 'border-slate-800 bg-slate-950/60'
    : 'border-slate-200/80 bg-slate-50/85';

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        className={`fixed left-4 top-[68px] z-20 flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${panelClass}`}
      >
        <PanelLeftOpen className="h-4 w-4 text-blue-500" />
        <span>当前视野地标</span>
        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
          {viewportEntities.length}
        </span>
      </button>
    );
  }

  const localTime = selectedEntity
    ? getStateLocalTime(selectedEntity.stateCode, selectedEntity.lng)
    : selectedState
      ? getStateLocalTime(selectedState.code, selectedState.lng)
      : searchedPlace
        ? getStateLocalTime(undefined, searchedPlace.lng)
        : null;

  return (
    <aside
      className={`fixed bottom-0 left-0 right-0 z-20 flex max-h-[56vh] flex-col overflow-hidden rounded-t-3xl border shadow-2xl backdrop-blur-xl sm:bottom-4 sm:left-4 sm:right-auto sm:top-[68px] sm:max-h-none sm:w-[388px] sm:rounded-2xl ${panelClass}`}
    >
      {/* 头部标题栏（固定） */}
      <div
        className={`flex shrink-0 items-center justify-between border-b px-4 py-3 ${
          isDark ? 'border-slate-800' : 'border-slate-200/80'
        }`}
      >
        <div>
          <div className="flex items-center gap-2 text-sm font-bold">
            <Compass className="h-4 w-4 text-blue-500" />
            全球全景探索地图
          </div>
          <div className="text-[11px] text-slate-400">
            World Explorer · 地标与赛事详情
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          className={`rounded-lg p-1.5 ${
            isDark
              ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
          title="收起侧边栏"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* 主标签（固定） */}
      <div
        className={`grid shrink-0 grid-cols-2 gap-1 border-b p-2 ${
          isDark ? 'border-slate-800' : 'border-slate-200/80'
        }`}
      >
        <button
          type="button"
          onClick={() => setTab('explore')}
          className={`rounded-xl py-1.5 text-xs font-semibold transition ${
            tab === 'explore'
              ? 'bg-blue-600 text-white shadow'
              : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          详情与热点区域
        </button>
        <button
          type="button"
          onClick={() => setTab('saved')}
          className={`rounded-xl py-1.5 text-xs font-semibold transition ${
            tab === 'saved'
              ? 'bg-blue-600 text-white shadow'
              : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          收藏夹 ({favorites.length + savedPlaces.length})
        </button>
      </div>

      {/* 内容区域（独立滚动） */}
      <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
        {tab === 'explore' ? (
          <>
            {selectedEntity && (
              <EntityDetailSection
                isDark={isDark}
                subCardClass={subCardClass}
                entity={selectedEntity}
                allEntities={allEntities}
                matchupOpponent={matchupOpponent}
                activeMatchupId={activeMatchupId}
                isFavorite={favorites.includes(selectedEntity.id)}
                weather={weather}
                opponentWeather={opponentWeather}
                localTime={localTime}
                onToggleFavorite={onToggleFavoriteEntity}
                onSelectEntity={onSelectEntity}
                onSelectMatchupOpponent={onSelectMatchupOpponent}
              />
            )}

            {!selectedEntity && (searchedPlace || selectedState) && (
              <PlaceAndStateDetail
                isDark={isDark}
                subCardClass={subCardClass}
                searchedPlace={searchedPlace}
                selectedState={selectedState}
                weather={weather}
                localTime={localTime}
                onSaveSearchedPlace={onSaveSearchedPlace}
              />
            )}

            <ExploreOverviewSection
              isDark={isDark}
              subCardClass={subCardClass}
              showViewportSection={!selectedEntity && !searchedPlace && !selectedState}
              enabledEntityLayerCount={enabledEntityLayerCount}
              viewportEntities={viewportEntities}
              onOpenLayersPanel={onOpenLayersPanel}
              onSelectEntity={onSelectEntity}
              onFlyToHotspot={onFlyToHotspot}
            />
          </>
        ) : (
          <FavoritesTab
            isDark={isDark}
            allEntities={allEntities}
            favorites={favorites}
            savedPlaces={savedPlaces}
            showFavoritesRoute={showFavoritesRoute}
            onToggleFavoritesRoute={onToggleFavoritesRoute}
            onToggleFavoriteEntity={onToggleFavoriteEntity}
            onSelectEntity={onSelectEntity}
            onFlyToCoords={onFlyToCoords}
            onUpdateSavedPlace={onUpdateSavedPlace}
            onDeleteSavedPlace={onDeleteSavedPlace}
            onImportSavedPlaces={onImportSavedPlaces}
          />
        )}
      </div>
    </aside>
  );
};
