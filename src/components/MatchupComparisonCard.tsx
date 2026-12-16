import React from 'react';
import { Plane, X } from 'lucide-react';
import type { MapEntity, WeatherInfo } from '../types/map';
import { getDistanceKm } from '../utils/geo';
import { getStateLocalTime, getTimezoneDiffText } from '../utils/timezone';

interface MatchupComparisonCardProps {
  isDark: boolean;
  entity: MapEntity;
  opponent: MapEntity;
  entityWeather: WeatherInfo | null;
  opponentWeather: WeatherInfo | null;
  entityLocalTimeText?: string;
  onSelectEntity: (entity: MapEntity) => void;
  onClearMatchup: () => void;
}

export const MatchupComparisonCard: React.FC<MatchupComparisonCardProps> = ({
  isDark,
  entity,
  opponent,
  entityWeather,
  opponentWeather,
  entityLocalTimeText,
  onSelectEntity,
  onClearMatchup,
}) => {
  const distKm = getDistanceKm(entity.lat, entity.lng, opponent.lat, opponent.lng);
  const totalMins = Math.round((distKm / 850) * 60 + 30);
  const flightText =
    distKm < 220
      ? '地面车程'
      : `约 ${Math.floor(totalMins / 60)}h ${totalMins % 60}m`;

  const tzDiff = getTimezoneDiffText(
    entity.stateCode,
    entity.lng,
    opponent.stateCode,
    opponent.lng
  );
  const oppTime = getStateLocalTime(opponent.stateCode, opponent.lng);

  const tempDiff =
    entityWeather && opponentWeather
      ? opponentWeather.temperature - entityWeather.temperature
      : null;
  const tempDiffText =
    tempDiff === null
      ? '温差计算中'
      : tempDiff === 0
        ? '气温相同'
        : tempDiff > 0
          ? `客场暖 +${tempDiff}°C`
          : `客场冷 ${tempDiff}°C`;

  const cardSurface = isDark
    ? 'border-orange-500/35 bg-orange-500/10'
    : 'border-orange-300/80 bg-orange-50/90';

  const subBoxSurface = isDark
    ? 'border-slate-800 bg-slate-900/80 text-slate-200'
    : 'border-orange-200/80 bg-white/90 text-slate-700';

  return (
    <div className={`space-y-2.5 rounded-2xl border p-3.5 ${cardSurface}`}>
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-1.5 text-xs font-bold ${
            isDark ? 'text-orange-400' : 'text-orange-600'
          }`}
        >
          <Plane className="h-3.5 w-3.5" />
          <span>
            {entity.shortName} ↔ {opponent.shortName} 航线对比
          </span>
        </div>
        <button
          type="button"
          onClick={onClearMatchup}
          className={`rounded-md p-1 text-slate-400 ${
            isDark
              ? 'hover:bg-slate-800/60 hover:text-slate-200'
              : 'hover:bg-orange-100 hover:text-slate-700'
          }`}
          title="清除航线"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <span
          className={`rounded-full px-2 py-0.5 font-mono font-semibold ${
            isDark
              ? 'bg-orange-500/20 text-orange-300'
              : 'bg-orange-100 text-orange-700'
          }`}
        >
          {Math.round(distKm).toLocaleString()} km
        </span>
        <span
          className={`rounded-full px-2 py-0.5 ${
            isDark
              ? 'bg-slate-800/80 text-slate-300'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          飞行 {flightText}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-semibold ${
            isDark
              ? 'bg-sky-500/20 text-sky-300'
              : 'bg-sky-100 text-sky-700'
          }`}
        >
          {tzDiff}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-semibold ${
            isDark
              ? 'bg-emerald-500/20 text-emerald-300'
              : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {tempDiffText}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className={`rounded-xl border p-2 ${subBoxSurface}`}>
          <div className="truncate font-semibold">{entity.city}（当前）</div>
          <div className="mt-1">
            {entityWeather
              ? `${entityWeather.emoji} ${entityWeather.temperature}°C · ${entityWeather.labelZh}`
              : '获取中...'}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400">
            {entityLocalTimeText}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectEntity(opponent)}
          className={`rounded-xl border p-2 text-left transition hover:border-orange-500/60 ${subBoxSurface}`}
          title="点击切换到对手详情"
        >
          <div
            className={`truncate font-semibold ${
              isDark ? 'text-orange-300' : 'text-orange-600'
            }`}
          >
            {opponent.city}（对手）
          </div>
          <div className="mt-1">
            {opponentWeather
              ? `${opponentWeather.emoji} ${opponentWeather.temperature}°C · ${opponentWeather.labelZh}`
              : '获取中...'}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400">
            {oppTime.timeText}
          </div>
        </button>
      </div>
    </div>
  );
};
