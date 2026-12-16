import React from 'react';
import {
  Box,
  Compass,
  Globe,
  Loader2,
  Minus,
  Plus,
  Ruler,
  LocateFixed,
} from 'lucide-react';
import type { MeasureMode } from '../types/map';

interface MapControlsProps {
  isDark: boolean;
  zoom: number;
  pitch: number;
  bearing: number;
  measureMode: MeasureMode;
  locating: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetGlobal: () => void;
  onResetNorth: () => void;
  onToggle3DPitch: () => void;
  onLocateUser: () => void;
  onMeasureModeChange: (mode: MeasureMode) => void;
  onFlyToPreset: (preset: 'global' | 'asia' | 'europe' | 'north-america') => void;
}

export const MapControls: React.FC<MapControlsProps> = ({
  isDark,
  zoom,
  pitch,
  bearing,
  measureMode,
  locating,
  onZoomIn,
  onZoomOut,
  onResetGlobal,
  onResetNorth,
  onToggle3DPitch,
  onLocateUser,
  onMeasureModeChange,
  onFlyToPreset,
}) => {
  const pillClass = isDark
    ? 'border-slate-700/80 bg-slate-900/90 text-slate-200 hover:bg-slate-800'
    : 'border-slate-200/90 bg-white/92 text-slate-700 hover:bg-white';

  const barClass = isDark
    ? 'border-slate-700/80 bg-slate-900/90 text-slate-200'
    : 'border-slate-200/90 bg-white/92 text-slate-700';

  const btnHover = isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100';

  return (
    <>
      {/* 上排：3 个独立圆角药丸按钮（亚洲、欧洲、北美洲） */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onFlyToPreset('asia')}
          className={`rounded-full border px-3 py-1 text-xs font-medium shadow-md backdrop-blur-md transition ${pillClass}`}
        >
          亚洲
        </button>
        <button
          type="button"
          onClick={() => onFlyToPreset('europe')}
          className={`rounded-full border px-3 py-1 text-xs font-medium shadow-md backdrop-blur-md transition ${pillClass}`}
        >
          欧洲
        </button>
        <button
          type="button"
          onClick={() => onFlyToPreset('north-america')}
          className={`rounded-full border px-3 py-1 text-xs font-medium shadow-md backdrop-blur-md transition ${pillClass}`}
        >
          北美洲
        </button>
      </div>

      {/* 下排：竖向整合控制条 */}
      <div
        className={`flex flex-col items-center gap-0.5 rounded-2xl border p-1 shadow-xl backdrop-blur-md ${barClass}`}
      >
        <button
          type="button"
          onClick={onZoomIn}
          className={`rounded-xl p-2 transition ${btnHover}`}
          title="放大"
        >
          <Plus className="h-4 w-4" />
        </button>

        <div className="font-mono text-[10px] tabular-nums text-slate-400">
          {zoom.toFixed(1)}
        </div>

        <button
          type="button"
          onClick={onZoomOut}
          className={`rounded-xl p-2 transition ${btnHover}`}
          title="缩小"
        >
          <Minus className="h-4 w-4" />
        </button>

        <div
          className={`my-0.5 h-px w-6 ${
            isDark ? 'bg-slate-700/80' : 'bg-slate-200'
          }`}
        />

        <button
          type="button"
          onClick={onResetGlobal}
          className={`rounded-xl p-2 transition ${btnHover}`}
          title="全球复位"
        >
          <Globe className="h-4 w-4 text-blue-500" />
        </button>

        <button
          type="button"
          onClick={onResetNorth}
          className={`rounded-xl p-2 transition ${btnHover}`}
          title={`正北复位 (${Math.round(bearing)}°)`}
        >
          <Compass
            className="h-4 w-4 text-blue-500 transition-transform"
            style={{ transform: `rotate(${-bearing}deg)` }}
          />
        </button>

        <button
          type="button"
          onClick={onToggle3DPitch}
          className={`rounded-xl p-2 transition ${
            pitch > 10
              ? 'bg-blue-600 text-white'
              : btnHover
          }`}
          title="3D 视角切换 (0° / 55°)"
        >
          <Box className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() =>
            onMeasureModeChange(
              measureMode === 'off'
                ? 'distance'
                : measureMode === 'distance'
                  ? 'area'
                  : 'off'
            )
          }
          className={`rounded-xl p-2 transition ${
            measureMode !== 'off' ? 'bg-blue-600 text-white' : btnHover
          }`}
          title="测距 / 测面积开关"
        >
          <Ruler className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onLocateUser}
          disabled={locating}
          className={`rounded-xl p-2 transition ${btnHover}`}
          title="GPS / IP 定位"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
        </button>
      </div>
    </>
  );
};
