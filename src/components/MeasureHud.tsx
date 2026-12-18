import React from 'react';
import { RotateCcw, Ruler, Square, Trash2, X } from 'lucide-react';
import type { MeasureMode, UserLocation } from '../types/map';
import { getDistanceKm, getPolygonAreaKm2 } from '../utils/geo';

interface MeasureHudProps {
  isDark: boolean;
  mode: MeasureMode;
  points: Array<[number, number]>;
  userLocation: UserLocation | null;
  onChangeMode: (mode: Exclude<MeasureMode, 'off'>) => void;
  onUndo: () => void;
  onClear: () => void;
  onExit: () => void;
}

function formatDistance(km: number): string {
  const miles = km * 0.621371;
  if (km < 1) {
    return `${Math.round(km * 1000)} m (${miles.toFixed(2)} mi)`;
  }
  return `${km.toFixed(2)} km (${miles.toFixed(2)} mi)`;
}

function formatArea(km2: number): string {
  const m2 = km2 * 1_000_000;
  if (km2 < 0.01) {
    return `${Math.round(m2).toLocaleString()} m²`;
  }
  if (km2 < 1) {
    return `${(km2 * 100).toFixed(2)} 公顷`;
  }
  return `${km2.toFixed(2)} km²`;
}

export const MeasureHud: React.FC<MeasureHudProps> = ({
  isDark,
  mode,
  points,
  userLocation,
  onChangeMode,
  onUndo,
  onClear,
  onExit,
}) => {
  if (mode === 'off') return null;

  let totalDistanceKm = 0;
  for (let i = 1; i < points.length; i++) {
    totalDistanceKm += getDistanceKm(
      points[i - 1][1],
      points[i - 1][0],
      points[i][1],
      points[i][0]
    );
  }

  let perimeterKm = totalDistanceKm;
  if (mode === 'area' && points.length >= 3) {
    perimeterKm += getDistanceKm(
      points[points.length - 1][1],
      points[points.length - 1][0],
      points[0][1],
      points[0][0]
    );
  }

  const areaKm2 = mode === 'area' && points.length >= 3 ? getPolygonAreaKm2(points) : 0;

  const lastPoint = points[points.length - 1];
  const distFromUser =
    userLocation && lastPoint
      ? getDistanceKm(userLocation.lat, userLocation.lng, lastPoint[1], lastPoint[0])
      : null;

  const actionBtnClass = isDark
    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
    : 'bg-slate-100 text-slate-700 hover:bg-slate-200';

  const modeOptions: Array<{
    id: Exclude<MeasureMode, 'off'>;
    label: string;
    icon: typeof Ruler;
    activeClass: string;
  }> = [
    {
      id: 'distance',
      label: '测距',
      icon: Ruler,
      activeClass: isDark
        ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
        : 'bg-blue-50 text-blue-700 border-blue-300',
    },
    {
      id: 'area',
      label: '测面积',
      icon: Square,
      activeClass: isDark
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
        : 'bg-emerald-50 text-emerald-700 border-emerald-300',
    },
  ];

  return (
    <div
      className={`fixed bottom-5 left-1/2 z-30 flex max-w-[calc(100vw-2rem)] min-w-[320px] -translate-x-1/2 flex-col gap-2 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-xl ${
        isDark
          ? 'border-slate-700/80 bg-slate-900/95 text-slate-100'
          : 'border-slate-200/90 bg-white/95 text-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {modeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeMode(opt.id)}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? opt.activeClass
                    : isDark
                      ? 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onExit}
          className={`rounded-lg p-1 transition ${
            isDark
              ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
          title="退出测量"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        className={`grid grid-cols-2 gap-2 rounded-xl border px-3 py-2 text-xs ${
          isDark
            ? 'border-slate-800 bg-slate-950/70'
            : 'border-slate-200/80 bg-slate-50'
        }`}
      >
        <div>
          <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {mode === 'distance' ? '总距离' : '多边形周长'}
          </div>
          <div className={`font-mono font-semibold ${isDark ? 'text-sky-300' : 'text-blue-600'}`}>
            {formatDistance(mode === 'distance' ? totalDistanceKm : perimeterKm)}
          </div>
        </div>
        {mode === 'area' ? (
          <div>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              闭合面积
            </div>
            <div
              className={`font-mono font-semibold ${
                isDark ? 'text-emerald-300' : 'text-emerald-600'
              }`}
            >
              {points.length >= 3 ? formatArea(areaKm2) : '至少 3 个点'}
            </div>
          </div>
        ) : (
          <div>
            <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              已标点数
            </div>
            <div className={`font-mono font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {points.length} 个点
            </div>
          </div>
        )}
      </div>

      {distFromUser !== null && (
        <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          末点距当前位置：
          <span className={`font-mono ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {formatDistance(distFromUser)}
          </span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-0.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={points.length === 0}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs transition disabled:opacity-40 ${actionBtnClass}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          撤销上一点
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={points.length === 0}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs transition disabled:opacity-40 ${actionBtnClass}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          清空
        </button>
        <button
          type="button"
          onClick={onExit}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            isDark
              ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
              : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
          }`}
        >
          退出测量
        </button>
      </div>
    </div>
  );
};
