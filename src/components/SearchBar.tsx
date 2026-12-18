import React, { useEffect, useMemo, useRef, useState } from 'react';
import { History, MapPin, Search, Trash2, X } from 'lucide-react';
import type {
  MapEntity,
  MapNetworkMode,
  SearchPlaceResult,
  StateInfo,
} from '../types/map';
import { CATEGORY_META } from '../data/categories';
import { US_STATES } from '../data/states';
import {
  WORLD_CAPITALS,
  WORLD_MAJOR_CITIES,
  WORLD_PORTS,
} from '../data/worldCapitals';
import { searchPlacesByKeyword } from '../services/geocodeService';
import { useLocalStorage } from '../hooks/useLocalStorage';

const SEARCH_HISTORY_KEY = 'world-explorer-search-history';
const LEGACY_SEARCH_HISTORY_KEY = 'usa-map-search-history';

interface SearchBarProps {
  isDark: boolean;
  networkMode: MapNetworkMode;
  entities: MapEntity[];
  onSelectEntity: (entity: MapEntity) => void;
  onSelectState: (state: StateInfo) => void;
  onSelectPlace: (place: SearchPlaceResult) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  isDark,
  networkMode,
  entities,
  onSelectEntity,
  onSelectState,
  onSelectPlace,
}) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remoteResults, setRemoteResults] = useState<SearchPlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [history, setHistory] = useLocalStorage<SearchPlaceResult[]>(
    SEARCH_HISTORY_KEY,
    [],
    { legacyKey: LEGACY_SEARCH_HISTORY_KEY }
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        inputRef.current?.blur();
        setFocused(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const localResults = useMemo<SearchPlaceResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list: SearchPlaceResult[] = [];

    for (const e of entities) {
      if (
        e.nameZh.toLowerCase().includes(q) ||
        e.nameEn.toLowerCase().includes(q) ||
        e.shortName.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.venueOrHQ.toLowerCase().includes(q)
      ) {
        list.push({
          id: `entity-${e.id}`,
          name: `${e.nameZh} (${e.shortName})`,
          subtitle: `${CATEGORY_META[e.category].labelZh} · ${e.city} · ${e.venueOrHQ}`,
          lat: e.lat,
          lng: e.lng,
          placeType: CATEGORY_META[e.category].labelZh,
          source: 'local',
          entity: e,
        });
      }
      if (list.length >= 8) break;
    }

    for (const s of US_STATES) {
      if (
        s.nameZh.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.code.toLowerCase() === q ||
        s.capitalZh.toLowerCase().includes(q)
      ) {
        list.push({
          id: `state-${s.code}`,
          name: `${s.nameZh} (${s.code})`,
          subtitle: `美国州 · 首府 ${s.capitalZh}`,
          lat: s.lat,
          lng: s.lng,
          placeType: '美国州',
          source: 'local',
          stateInfo: s,
        });
      }
    }

    for (const c of [...WORLD_CAPITALS, ...WORLD_MAJOR_CITIES]) {
      if (
        c.nameZh.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.countryZh.toLowerCase().includes(q)
      ) {
        list.push({
          id: c.id,
          name: `${c.flag} ${c.nameZh} (${c.nameEn})`,
          subtitle: `${c.countryZh} · ${c.isMajorCity ? '国际都市' : '首都'}`,
          lat: c.lat,
          lng: c.lng,
          placeType: c.isMajorCity ? '城市' : '首都',
          source: 'local',
        });
      }
    }

    for (const p of WORLD_PORTS) {
      if (
        p.nameZh.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.countryZh.toLowerCase().includes(q)
      ) {
        list.push({
          id: p.id,
          name: `⚓ ${p.nameZh} (${p.nameEn})`,
          subtitle: `${p.countryZh} · 国际重要港口`,
          lat: p.lat,
          lng: p.lng,
          placeType: '港口',
          source: 'local',
        });
      }
    }

    return list.slice(0, 10);
  }, [entities, query]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setSearching(true);

    const timer = setTimeout(async () => {
      const res = await searchPlacesByKeyword(q, networkMode, controller.signal);
      if (cancelled || controller.signal.aborted) return;
      setRemoteResults(res);
      setSearching(false);
    }, 380);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, networkMode]);

  const navigableItems = useMemo(
    () =>
      query.trim().length === 0
        ? history
        : [...localResults, ...remoteResults],
    [query, history, localResults, remoteResults]
  );

  useEffect(() => {
    setActiveIndex(-1);
    itemRefs.current = [];
  }, [query, focused, localResults.length, remoteResults.length, history.length]);

  useEffect(() => {
    if (activeIndex >= 0) {
      itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const saveToHistory = (item: SearchPlaceResult) => {
    setHistory((prev) => [item, ...prev.filter((h) => h.id !== item.id)].slice(0, 8));
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const handleChoose = (item: SearchPlaceResult) => {
    saveToHistory(item);
    setFocused(false);
    setActiveIndex(-1);
    if (item.entity) {
      onSelectEntity(item.entity);
    } else if (item.stateInfo) {
      onSelectState(item.stateInfo);
    } else {
      onSelectPlace(item);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (navigableItems.length === 0) return;
      e.preventDefault();
      setFocused(true);
      setActiveIndex((prev) => (prev + 1) % navigableItems.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      if (navigableItems.length === 0) return;
      e.preventDefault();
      setFocused(true);
      setActiveIndex((prev) =>
        prev <= 0 ? navigableItems.length - 1 : prev - 1
      );
      return;
    }
    if (e.key === 'Enter') {
      const chosen =
        activeIndex >= 0 && activeIndex < navigableItems.length
          ? navigableItems[activeIndex]
          : navigableItems[0];
      if (chosen) {
        e.preventDefault();
        handleChoose(chosen);
      }
    }
  };

  const showDropdown =
    focused && (query.trim().length > 0 || history.length > 0);

  const glassSurface = isDark
    ? 'border-slate-700/80 bg-slate-900/92 text-slate-100'
    : 'border-slate-200/90 bg-white/92 text-slate-800';

  const dropdownSurface = isDark
    ? 'border-slate-700/80 bg-slate-900/95 text-slate-100'
    : 'border-slate-200/90 bg-white/95 text-slate-800';

  const getItemClass = (index: number) =>
    activeIndex === index
      ? isDark
        ? 'bg-blue-500/20 ring-1 ring-blue-500/40'
        : 'bg-blue-50 ring-1 ring-blue-400/50'
      : isDark
        ? 'hover:bg-slate-800/80'
        : 'hover:bg-slate-100';

  return (
    <div ref={containerRef} className="flex flex-col gap-2 w-full">
      {/* 搜索框：高度约 40px, rounded-2xl, focus-within:ring-2 ring-blue-500/50 */}
      <div className="relative">
        <div
          className={`flex h-10 items-center gap-2 rounded-2xl border px-3.5 shadow-lg backdrop-blur-md transition focus-within:ring-2 focus-within:ring-blue-500/50 ${glassSurface}`}
        >
          <Search
            className={`h-4 w-4 shrink-0 ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索企业、高校、球队、城市或地标..."
            className={`w-full bg-transparent text-xs outline-none ${
              isDark
                ? 'text-slate-100 placeholder:text-slate-400'
                : 'text-slate-800 placeholder:text-slate-400'
            }`}
          />
          {!query && (
            <kbd
              className={`hidden shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] sm:inline-block ${
                isDark
                  ? 'border-slate-700 bg-slate-800/80 text-slate-400'
                  : 'border-slate-200 bg-slate-100 text-slate-400'
              }`}
            >
              Ctrl K
            </kbd>
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setRemoteResults([]);
              }}
              className={`rounded-md p-1 ${
                isDark
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              }`}
              title="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 下拉搜索结果 */}
        {showDropdown && (
          <div
            className={`custom-scrollbar absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[360px] overflow-y-auto rounded-2xl border p-2 shadow-2xl backdrop-blur-xl ${dropdownSurface}`}
          >
            {query.trim().length === 0 ? (
              <div>
                <div className="flex items-center justify-between px-2 py-1 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" />
                    最近搜索
                  </span>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="flex items-center gap-1 hover:text-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                    清空
                  </button>
                </div>
                <div className="mt-1 space-y-1">
                  {history.map((item, idx) => (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleChoose(item)}
                      className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${getItemClass(
                        idx
                      )}`}
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium">{item.name}</div>
                        <div className="truncate text-[11px] text-slate-400">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {localResults.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      内置实体与地理库
                    </div>
                    {localResults.map((item, idx) => (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleChoose(item)}
                        className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${getItemClass(
                          idx
                        )}`}
                      >
                        <span
                          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: item.entity?.color || '#2563eb',
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium">{item.name}</div>
                          <div className="truncate text-[11px] text-slate-400">
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>全球在线地名检索</span>
                    {searching && <span className="text-blue-500">检索中...</span>}
                  </div>
                  {remoteResults.length === 0 && !searching && (
                    <div className="px-2.5 py-2 text-xs text-slate-400">
                      未找到更多远程地名结果
                    </div>
                  )}
                  {remoteResults.map((item, idx) => {
                    const navIdx = localResults.length + idx;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[navIdx] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(navIdx)}
                        onClick={() => handleChoose(item)}
                        className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${getItemClass(
                          navIdx
                        )}`}
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium">{item.name}</div>
                          <div className="truncate text-[11px] text-slate-400">
                            {item.subtitle} · ({item.source})
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
