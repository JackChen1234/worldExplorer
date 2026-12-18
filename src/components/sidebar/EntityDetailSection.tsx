import React from 'react';
import {
  Building2,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
} from 'lucide-react';
import type { MapEntity, WeatherInfo } from '../../types/map';
import { CATEGORY_META } from '../../data/categories';
import { getNearbyEntities, getSharedVenueEntities } from '../../utils/geo';
import { TeamSeasonPanel } from '../TeamSeasonPanel';
import { MatchupComparisonCard } from '../MatchupComparisonCard';

interface EntityDetailSectionProps {
  isDark: boolean;
  subCardClass: string;
  entity: MapEntity;
  allEntities: MapEntity[];
  matchupOpponent: MapEntity | null;
  activeMatchupId: string | null;
  isFavorite: boolean;
  weather: WeatherInfo | null;
  opponentWeather: WeatherInfo | null;
  localTime: { labelZh: string; timeText: string } | null;
  onToggleFavorite: (id: string) => void;
  onSelectEntity: (entity: MapEntity) => void;
  onSelectMatchupOpponent: (gameId: string, opponent: MapEntity | null) => void;
}

export const EntityDetailSection: React.FC<EntityDetailSectionProps> = ({
  isDark,
  subCardClass,
  entity,
  allEntities,
  matchupOpponent,
  activeMatchupId,
  isFavorite,
  weather,
  opponentWeather,
  localTime,
  onToggleFavorite,
  onSelectEntity,
  onSelectMatchupOpponent,
}) => {
  const nearby = getNearbyEntities(entity, allEntities, 55, 6);
  const sharedVenue = getSharedVenueEntities(entity, allEntities);
  const meta = CATEGORY_META[entity.category];

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 ${subCardClass}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                isDark ? meta.darkBadgeClass : meta.lightBadgeClass
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              {meta.labelZh}
            </span>
            <h2 className="mt-2 text-base font-bold">{entity.nameZh}</h2>
            <div className="text-[11px] text-slate-400">
              {entity.nameEn} · {entity.shortName}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(entity.id)}
            className={`rounded-xl border p-2 transition ${
              isFavorite
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-500'
                : isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-rose-400'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-rose-500'
            }`}
            title="收藏实体"
          >
            <Heart
              className="h-4 w-4"
              fill={isFavorite ? 'currentColor' : 'none'}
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
              {entity.city}, {entity.state} ({entity.stateCode})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {entity.venueOrHQ} · 成立于 {entity.founded} 年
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
          亮点：{entity.highlight}
        </div>
        <p
          className={`mt-2.5 text-xs leading-relaxed ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {entity.description}
        </p>

        {entity.website && (
          <a
            href={entity.website}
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
          entity={entity}
          opponent={matchupOpponent}
          entityWeather={weather}
          opponentWeather={opponentWeather}
          entityLocalTimeText={localTime?.timeText}
          onSelectEntity={onSelectEntity}
          onClearMatchup={() => onSelectMatchupOpponent('', null)}
        />
      )}

      {/* 体育联赛赛程/阵容/排名 */}
      {meta.supportsSportsApi && (
        <TeamSeasonPanel
          isDark={isDark}
          entity={entity}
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
            {nearby.map(({ entity: nearEnt, distanceKm }) => (
              <button
                key={nearEnt.id}
                type="button"
                onClick={() => onSelectEntity(nearEnt)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                  isDark
                    ? 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: nearEnt.color }}
                  />
                  <span className="truncate">{nearEnt.nameZh}</span>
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
  );
};
