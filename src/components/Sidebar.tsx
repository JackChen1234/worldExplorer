import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Building2,
  Clock,
  Compass,
  Download,
  ExternalLink,
  Heart,
  Layers,
  MapPin,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  HotspotRegion,
  MapEntity,
  ReverseLookupResult,
  SavedPlace,
  StateInfo,
  WeatherInfo,
} from '../types/map';
import { CATEGORY_META } from '../data/entities';
import { HOTSPOT_REGIONS } from '../data/states';
import { fetchWeather } from '../services/weatherService';
import { getStateLocalTime } from '../utils/timezone';
import { getNearbyEntities, getSharedVenueEntities } from '../utils/geo';
import { TeamSeasonPanel } from './TeamSeasonPanel';
import { MatchupComparisonCard } from './MatchupComparisonCard';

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
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editRating, setEditRating] = useState<number>(5);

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
    fetchWeather(targetCoords.lat, targetCoords.lng).then((w) => {
      if (!cancelled) setWeather(w);
    });
    return () => {
      cancelled = true;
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
    setOpponentWeather(null);
    fetchWeather(matchupOpponent.lat, matchupOpponent.lng).then((res) => {
      if (!cancelled) setOpponentWeather(res);
    });
    return () => {
      cancelled = true;
    };
  }, [matchupOpponent]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(savedPlaces, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-explorer-places-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportSavedPlaces(parsed as SavedPlace[]);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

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

  const nearby = selectedEntity
    ? getNearbyEntities(selectedEntity, allEntities, 55, 6)
    : [];
  const sharedVenue = selectedEntity
    ? getSharedVenueEntities(selectedEntity, allEntities)
    : [];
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
            {/* 1. 实体详情视图 */}
            {selectedEntity && (
              <div className="space-y-4">
                <div className={`rounded-2xl border p-4 ${subCardClass}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                          isDark
                            ? CATEGORY_META[selectedEntity.category].darkBadgeClass
                            : CATEGORY_META[selectedEntity.category].lightBadgeClass
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor:
                              CATEGORY_META[selectedEntity.category].color,
                          }}
                        />
                        {CATEGORY_META[selectedEntity.category].labelZh}
                      </span>
                      <h2 className="mt-2 text-base font-bold">
                        {selectedEntity.nameZh}
                      </h2>
                      <div className="text-[11px] text-slate-400">
                        {selectedEntity.nameEn} · {selectedEntity.shortName}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavoriteEntity(selectedEntity.id)}
                      className={`rounded-xl border p-2 transition ${
                        favorites.includes(selectedEntity.id)
                          ? 'border-rose-500/50 bg-rose-500/15 text-rose-500'
                          : isDark
                            ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-rose-400'
                            : 'border-slate-200 bg-white text-slate-500 hover:text-rose-500'
                      }`}
                      title="收藏实体"
                    >
                      <Heart
                        className="h-4 w-4"
                        fill={
                          favorites.includes(selectedEntity.id) ? 'currentColor' : 'none'
                        }
                      />
                    </button>
                  </div>

                  <div
                    className={`mt-3 space-y-1.5 text-xs ${
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-sky-500" />
                      <span>
                        {selectedEntity.city}, {selectedEntity.state} ({selectedEntity.stateCode})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-emerald-500" />
                      <span>
                        {selectedEntity.venueOrHQ} · 成立于 {selectedEntity.founded} 年
                      </span>
                    </div>
                  </div>

                  {/* 天气与当地时间 */}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div
                      className={`rounded-xl border px-2.5 py-2 text-xs ${
                        isDark
                          ? 'border-slate-800 bg-slate-900/80'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div
                        className={`text-[10px] ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        实时天气
                      </div>
                      <div
                        className={`mt-0.5 font-medium ${
                          isDark ? 'text-slate-100' : 'text-slate-800'
                        }`}
                      >
                        {weather
                          ? `${weather.emoji} ${weather.temperature}°C · ${weather.labelZh}`
                          : '获取中...'}
                      </div>
                    </div>
                    <div
                      className={`rounded-xl border px-2.5 py-2 text-xs ${
                        isDark
                          ? 'border-slate-800 bg-slate-900/80'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-1 text-[10px] ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {localTime?.labelZh}
                      </div>
                      <div
                        className={`mt-0.5 font-mono font-medium ${
                          isDark ? 'text-slate-100' : 'text-slate-800'
                        }`}
                      >
                        {localTime?.timeText}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`mt-3 rounded-xl px-3 py-2 text-xs font-medium ${
                      isDark
                        ? 'bg-sky-500/10 text-sky-300'
                        : 'bg-sky-50 text-sky-700 border border-sky-200/70'
                    }`}
                  >
                    亮点：{selectedEntity.highlight}
                  </div>
                  <p
                    className={`mt-2.5 text-xs leading-relaxed ${
                      isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {selectedEntity.description}
                  </p>

                  {selectedEntity.website && (
                    <a
                      href={selectedEntity.website}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium hover:underline ${
                        isDark ? 'text-sky-400' : 'text-blue-600'
                      }`}
                    >
                      访问官方网站
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {/* 主客场航线：时差与天气对比 */}
                {matchupOpponent && (
                  <MatchupComparisonCard
                    isDark={isDark}
                    entity={selectedEntity}
                    opponent={matchupOpponent}
                    entityWeather={weather}
                    opponentWeather={opponentWeather}
                    entityLocalTimeText={localTime?.timeText}
                    onSelectEntity={onSelectEntity}
                    onClearMatchup={() => onSelectMatchupOpponent('', null)}
                  />
                )}

                {/* 体育联赛赛程/阵容/排名 */}
                {CATEGORY_META[selectedEntity.category].supportsSportsApi && (
                  <TeamSeasonPanel
                    isDark={isDark}
                    entity={selectedEntity}
                    allEntities={allEntities}
                    activeMatchupId={activeMatchupId}
                    onSelectMatchupOpponent={onSelectMatchupOpponent}
                    onFocusEntity={onSelectEntity}
                  />
                )}

                {/* 同场馆共用实体 */}
                {sharedVenue.length > 0 && (
                  <div className={`rounded-2xl border p-3 ${subCardClass}`}>
                    <div
                      className={`mb-2 text-xs font-semibold ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      同场馆共用实体
                    </div>
                    <div className="space-y-1.5">
                      {sharedVenue.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectEntity(item)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                            isDark
                              ? 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
                              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70'
                          }`}
                        >
                          <span>{item.nameZh}</span>
                          <span
                            className={`text-[10px] ${
                              isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {CATEGORY_META[item.category].labelZh}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 附近实体推荐 */}
                {nearby.length > 0 && (
                  <div className={`rounded-2xl border p-3 ${subCardClass}`}>
                    <div
                      className={`mb-2 text-xs font-semibold ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      附近 55km 内探索推荐
                    </div>
                    <div className="space-y-1.5">
                      {nearby.map(({ entity, distanceKm }) => (
                        <button
                          key={entity.id}
                          type="button"
                          onClick={() => onSelectEntity(entity)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                            isDark
                              ? 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
                              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: entity.color }}
                            />
                            <span className="truncate">{entity.nameZh}</span>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-[10px] ${
                              isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {distanceKm.toFixed(1)} km
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. 空白点击/搜索地名逆地理编码详情 */}
            {!selectedEntity && searchedPlace && (
              <div className={`rounded-2xl border p-4 space-y-3 ${subCardClass}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        isDark
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {searchedPlace.placeType || '地理坐标'}
                    </span>
                    <h2 className="mt-1.5 text-base font-bold">
                      {searchedPlace.name}
                    </h2>
                    <div
                      className={`mt-0.5 text-xs ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {searchedPlace.subtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSaveSearchedPlace(searchedPlace)}
                    className="flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-blue-500"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    收藏地点
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div
                    className={`rounded-xl border px-2.5 py-2 text-xs ${
                      isDark
                        ? 'border-slate-800 bg-slate-900/80'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div
                      className={`text-[10px] ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      当地天气
                    </div>
                    <div
                      className={`mt-0.5 ${
                        isDark ? 'text-slate-100' : 'text-slate-800'
                      }`}
                    >
                      {weather
                        ? `${weather.emoji} ${weather.temperature}°C · ${weather.labelZh}`
                        : '查询中...'}
                    </div>
                  </div>
                  <div
                    className={`rounded-xl border px-2.5 py-2 text-xs ${
                      isDark
                        ? 'border-slate-800 bg-slate-900/80'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div
                      className={`text-[10px] ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {localTime?.labelZh}
                    </div>
                    <div
                      className={`mt-0.5 font-mono ${
                        isDark ? 'text-slate-100' : 'text-slate-800'
                      }`}
                    >
                      {localTime?.timeText}
                    </div>
                  </div>
                </div>

                {searchedPlace.wikiSummary && (
                  <div
                    className={`rounded-xl border p-3 text-xs leading-relaxed ${
                      isDark
                        ? 'border-slate-800 bg-slate-900/60 text-slate-300'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <div
                      className={`mb-1 text-[11px] font-semibold ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      维基百科简介
                    </div>
                    {searchedPlace.wikiSummary}
                  </div>
                )}
              </div>
            )}

            {/* 3. 美国州详情 */}
            {!selectedEntity && !searchedPlace && selectedState && (
              <div className={`rounded-2xl border p-4 space-y-2 ${subCardClass}`}>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isDark
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  美国行政区 · {selectedState.code}
                </span>
                <h2 className="text-lg font-bold">
                  {selectedState.nameZh} ({selectedState.nameEn})
                </h2>
                <div
                  className={`text-xs ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  首府：{selectedState.capitalZh} ({selectedState.capital})
                </div>
                {localTime && (
                  <div
                    className={`text-xs ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    当地时间：{localTime.timeText} ({localTime.labelZh})
                  </div>
                )}
              </div>
            )}

            {/* 空状态引导 / 当前视野地标 */}
            {!selectedEntity && !searchedPlace && !selectedState && (
              enabledEntityLayerCount === 0 ? (
                <div
                  className={`rounded-2xl border p-3.5 ${
                    isDark
                      ? 'border-blue-500/30 bg-blue-500/10 text-slate-200'
                      : 'border-blue-200 bg-blue-50/70 text-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold">
                        尚未开启地标图层
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        可在右上角「图层」中按需勾选知名企业、高校或体育球队，或直接搜索（快捷键 Ctrl+K / /）。
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenLayersPanel}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow transition hover:bg-blue-500"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    打开图层面板
                  </button>
                </div>
              ) : (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-blue-500" />
                      当前视野地标 ({viewportEntities.length})
                    </span>
                    {viewportEntities.length > 12 && (
                      <span className="text-[10px] text-slate-400">
                        显示前 12 项
                      </span>
                    )}
                  </div>
                  {viewportEntities.length === 0 ? (
                    <div
                      className={`rounded-xl border px-3 py-2.5 text-[11px] text-slate-400 ${subCardClass}`}
                    >
                      当前地图视野内暂无已开启分类的地标，可拖动或缩放地图探索其他区域。
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {viewportEntities.slice(0, 12).map((ent) => (
                        <button
                          key={ent.id}
                          type="button"
                          onClick={() => onSelectEntity(ent)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${subCardClass} ${
                            isDark
                              ? 'hover:border-blue-500/50 hover:bg-slate-800/60'
                              : 'hover:border-blue-400 hover:bg-blue-50/40'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: ent.color }}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold">
                                {ent.nameZh}
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                {CATEGORY_META[ent.category].labelZh} · {ent.city}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}

            {/* 热门探索区域快捷跳转 */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Navigation className="h-3.5 w-3.5 text-sky-400" />
                全球热门探索区域
              </div>
              <div className="grid grid-cols-1 gap-2">
                {HOTSPOT_REGIONS.map((region) => (
                  <button
                    key={region.id}
                    type="button"
                    onClick={() => onFlyToHotspot(region)}
                    className={`rounded-xl border p-3 text-left transition ${subCardClass} ${
                      isDark
                        ? 'hover:border-blue-500/50 hover:bg-slate-800/60'
                        : 'hover:border-blue-400 hover:bg-blue-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{region.nameZh}</span>
                      <span className="text-[10px] text-slate-400">{region.nameEn}</span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {region.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          /* 收藏与自定义地点管理 */
          <div className="space-y-4">
            {/* 导入导出与串联路线 */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleFavoritesRoute}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  showFavoritesRoute
                    ? isDark
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : 'border-amber-400 bg-amber-50 text-amber-700'
                    : isDark
                      ? 'border-slate-700 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Route className="h-3.5 w-3.5" />
                {showFavoritesRoute ? '隐藏收藏路线' : '串联收藏路线'}
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                  isDark
                    ? 'border-slate-700 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                导出 JSON
              </button>

              <label
                className={`flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                  isDark
                    ? 'border-slate-700 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                导入
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
            </div>

            {/* 收藏的内置实体 */}
            <div>
              <div
                className={`mb-2 text-xs font-semibold ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                已收藏实体 ({favorites.length})
              </div>
              {favorites.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed py-4 text-center text-xs ${
                    isDark
                      ? 'border-slate-800 text-slate-500'
                      : 'border-slate-200 text-slate-400'
                  }`}
                >
                  点击任意实体右上角爱心即可收藏
                </div>
              ) : (
                <div className="space-y-1.5">
                  {favorites.map((id) => {
                    const ent = allEntities.find((e) => e.id === id);
                    if (!ent) return null;
                    return (
                      <div
                        key={ent.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          isDark
                            ? 'border-slate-800 bg-slate-950/50'
                            : 'border-slate-200 bg-slate-50/90'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectEntity(ent)}
                          className={`truncate text-left font-medium ${
                            isDark
                              ? 'text-slate-100 hover:text-sky-400'
                              : 'text-slate-800 hover:text-blue-600'
                          }`}
                        >
                          {ent.nameZh} · {ent.city}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavoriteEntity(ent.id)}
                          className={
                            isDark
                              ? 'text-rose-400 hover:text-rose-300'
                              : 'text-rose-500 hover:text-rose-600'
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 自定义保存地点 */}
            <div>
              <div
                className={`mb-2 text-xs font-semibold ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                自定义保存地点 ({savedPlaces.length})
              </div>
              {savedPlaces.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed py-4 text-center text-xs ${
                    isDark
                      ? 'border-slate-800 text-slate-500'
                      : 'border-slate-200 text-slate-400'
                  }`}
                >
                  点击地图任意位置并点击「收藏地点」即可保存
                </div>
              ) : (
                <div className="space-y-2">
                  {savedPlaces.map((place) => {
                    const isEditing = editingPlaceId === place.id;
                    return (
                      <div
                        key={place.id}
                        className={`rounded-xl border p-3 text-xs ${
                          isDark
                            ? 'border-slate-800 bg-slate-950/60'
                            : 'border-slate-200 bg-slate-50/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onFlyToCoords(place.lat, place.lng, 12)}
                            className={`text-left font-semibold ${
                              isDark
                                ? 'text-slate-100 hover:text-sky-400'
                                : 'text-slate-800 hover:text-blue-600'
                            }`}
                          >
                            {place.name}
                          </button>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditing) {
                                  setEditingPlaceId(null);
                                } else {
                                  setEditingPlaceId(place.id);
                                  setEditNote(place.note || '');
                                  setEditTags((place.tags || []).join(', '));
                                  setEditRating(place.rating ?? 5);
                                }
                              }}
                              className={`text-[11px] hover:underline ${
                                isDark ? 'text-sky-400' : 'text-blue-600'
                              }`}
                            >
                              {isEditing ? '取消' : '编辑'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSavedPlace(place.id)}
                              className={`hover:text-rose-500 ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div
                          className={`mt-0.5 text-[11px] ${
                            isDark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {place.subtitle}
                        </div>

                        {place.rating && !isEditing && (
                          <div className="mt-1 flex items-center gap-0.5 text-amber-400">
                            {Array.from({ length: place.rating }).map((_, idx) => (
                              <Star key={idx} className="h-3 w-3 fill-current" />
                            ))}
                          </div>
                        )}

                        {place.note && !isEditing && (
                          <div
                            className={`mt-1.5 text-[11px] ${
                              isDark ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            备注：{place.note}
                          </div>
                        )}

                        {place.tags && place.tags.length > 0 && !isEditing && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {place.tags.map((tag) => (
                              <span
                                key={tag}
                                className={`rounded px-1.5 py-0.5 text-[10px] ${
                                  isDark
                                    ? 'bg-slate-800 text-sky-300'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200/80'
                                }`}
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {isEditing && (
                          <div
                            className={`mt-2 space-y-2 border-t pt-2 ${
                              isDark ? 'border-slate-800' : 'border-slate-200'
                            }`}
                          >
                            <input
                              type="text"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              placeholder="添加备注..."
                              className={`w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-blue-500 ${
                                isDark
                                  ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500'
                                  : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400'
                              }`}
                            />
                            <input
                              type="text"
                              value={editTags}
                              onChange={(e) => setEditTags(e.target.value)}
                              placeholder="标签（逗号分隔）"
                              className={`w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-blue-500 ${
                                isDark
                                  ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500'
                                  : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400'
                              }`}
                            />
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                <span
                                  className={`text-[11px] ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  评分：
                                </span>
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <button
                                    key={n}
                                    type="button"
                                    onClick={() => setEditRating(n)}
                                    className={
                                      n <= editRating
                                        ? 'text-amber-400'
                                        : isDark
                                          ? 'text-slate-600'
                                          : 'text-slate-300'
                                    }
                                  >
                                    <Star className="h-3.5 w-3.5 fill-current" />
                                  </button>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateSavedPlace({
                                    ...place,
                                    note: editNote.trim() || undefined,
                                    tags: editTags
                                      .split(/[,，]/)
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                    rating: editRating,
                                  });
                                  setEditingPlaceId(null);
                                }}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                  isDark
                                    ? 'bg-sky-500 text-slate-950'
                                    : 'bg-blue-600 text-white'
                                }`}
                              >
                                保存
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
