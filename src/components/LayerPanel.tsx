import React, { useState } from 'react';
import { Check, ChevronDown, Layers, RotateCcw, X } from 'lucide-react';
import type {
  BaseMapStyleId,
  LayerCategory,
  MapNetworkMode,
  OverlayLayersState,
} from '../types/map';
import { BASE_MAP_OPTIONS, CATEGORY_META } from '../data/categories';

interface LayerPanelProps {
  isDark: boolean;
  onClose: () => void;
  networkMode: MapNetworkMode;
  onNetworkModeChange: (mode: MapNetworkMode) => void;
  baseStyle: BaseMapStyleId;
  onBaseStyleChange: (style: BaseMapStyleId) => void;
  overlays: OverlayLayersState;
  onToggleOverlay: (key: keyof OverlayLayersState) => void;
  onSetOverlaysBatch: (
    keys: Array<keyof OverlayLayersState>,
    enabled: boolean
  ) => void;
  onResetDefaults: () => void;
  countsByCategory: Record<LayerCategory, number>;
}

const GEO_ENV_LAYERS: Array<{
  key: keyof OverlayLayersState;
  label: string;
  desc: string;
}> = [
  { key: 'states', label: '州/国家边界', desc: 'OpenFreeMap 与 TopoJSON 边界' },
  { key: 'flags', label: '国家国旗与首都', desc: '全球主要国家国旗与首都标签' },
  { key: 'geoLines', label: '经纬参考线', desc: '赤道、回归线、极圈、本初子午线' },
  { key: 'terminator', label: '昼夜晨昏线', desc: '实时太阳直射与夜半球阴影' },
  { key: 'heatmap', label: '实体分布热力图', desc: '聚合密度热力可视化' },
  { key: 'weatherRadar', label: '实时降水雷达', desc: 'RainViewer 全球动态气象雷达' },
  { key: 'weatherCities', label: '全球城市天气', desc: '主要城市实时气温与天气' },
];

export const LayerPanel: React.FC<LayerPanelProps> = ({
  isDark,
  onClose,
  networkMode,
  onNetworkModeChange,
  baseStyle,
  onBaseStyleChange,
  overlays,
  onToggleOverlay,
  onSetOverlaysBatch,
  onResetDefaults,
  countsByCategory,
}) => {
  const entityCategories = Object.values(CATEGORY_META);
  const geoKeys = GEO_ENV_LAYERS.map((g) => g.key);
  const entityKeys = entityCategories.map((c) => c.id);

  const [baseStyleOpen, setBaseStyleOpen] = useState(true);
  const [geoLayersOpen, setGeoLayersOpen] = useState(true);
  const [entityLayersOpen, setEntityLayersOpen] = useState(true);

  const activeGeoCount = geoKeys.filter((k) => overlays[k]).length;
  const activeEntityCount = entityKeys.filter((k) => overlays[k]).length;

  const panelClass = isDark
    ? 'border-slate-700/80 bg-slate-900/95 text-slate-100'
    : 'border-slate-200/90 bg-white/95 text-slate-800';

  const cardBaseClass = isDark
    ? 'border-slate-700/70 bg-slate-800/60 hover:border-slate-600'
    : 'border-slate-200 bg-slate-50/80 hover:border-slate-300';

  return (
    <div
      className={`custom-scrollbar max-h-[calc(100vh-100px)] w-[calc(100vw-2rem)] sm:w-[340px] flex flex-col overflow-y-auto rounded-2xl border shadow-2xl backdrop-blur-xl ${panelClass}`}
    >
      <div
        className={`flex items-center justify-between border-b px-4 py-3 ${
          isDark ? 'border-slate-800' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Layers className="h-4 w-4 text-blue-500" />
          底图与图层控制
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onResetDefaults}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
              isDark
                ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
            title="恢复默认底图与图层设置"
          >
            <RotateCcw className="h-3 w-3" />
            恢复默认
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1 ${
              isDark
                ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* 网络与地图提供商模式切换（全球原版 vs 国内极速） */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              网络与地图源方案
            </span>
            <span className="text-[10px] text-slate-400">
              {networkMode === 'cn' ? '高德瓦片 · 国内免代理' : 'Bing / Esri / OFM'}
            </span>
          </div>
          <div
            className={`grid grid-cols-2 gap-1 rounded-xl border p-1 ${
              isDark
                ? 'border-slate-700/80 bg-slate-950/70'
                : 'border-slate-200 bg-slate-100/90'
            }`}
          >
            <button
              type="button"
              onClick={() => onNetworkModeChange('global')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                networkMode === 'global'
                  ? 'bg-blue-600 text-white shadow'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              全球原版
            </button>
            <button
              type="button"
              onClick={() => onNetworkModeChange('cn')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                networkMode === 'cn'
                  ? 'bg-emerald-600 text-white shadow'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              国内极速（高德）
            </button>
          </div>
        </div>

        {/* 底图样式区：2x2 卡片网格，顶部 h-9 渐变预览色块，选中态右上角蓝色对勾徽章 */}
        <div>
          <button
            type="button"
            onClick={() => setBaseStyleOpen((v) => !v)}
            className="mb-2 flex w-full items-center justify-between text-left"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              底图样式
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                baseStyleOpen ? 'rotate-0' : '-rotate-90'
              }`}
            />
          </button>
          {baseStyleOpen && (
            <div className="grid grid-cols-2 gap-2">
              {BASE_MAP_OPTIONS.map((opt) => {
                const selected = baseStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onBaseStyleChange(opt.id)}
                    className={`relative flex flex-col overflow-hidden rounded-xl border text-left transition ${
                      selected
                        ? 'border-blue-500 ring-2 ring-blue-500/30'
                        : cardBaseClass
                    }`}
                  >
                    <div
                      className={`h-9 w-full bg-gradient-to-r ${opt.previewGradient}`}
                    />
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                    <div className="p-2">
                      <div className="text-xs font-semibold">{opt.nameZh}</div>
                      <div className="text-[10px] text-slate-400">{opt.nameEn}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 地理与气象图层（7 项） */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setGeoLayersOpen((v) => !v)}
              className="flex items-center gap-1.5 text-left"
            >
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  geoLayersOpen ? 'rotate-0' : '-rotate-90'
                }`}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                地理与气象图层
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {activeGeoCount}/{GEO_ENV_LAYERS.length}
              </span>
            </button>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onSetOverlaysBatch(geoKeys, true)}
                className="rounded-md bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-500 hover:bg-blue-500/25"
              >
                全选
              </button>
              <button
                type="button"
                onClick={() => onSetOverlaysBatch(geoKeys, false)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  isDark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                清空
              </button>
            </div>
          </div>

          {geoLayersOpen && (
            <div className="space-y-1.5">
              {GEO_ENV_LAYERS.map((item) => (
                <label
                  key={item.key}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 ${cardBaseClass}`}
                >
                  <div className="pr-2">
                    <div className="text-xs font-medium">{item.label}</div>
                    <div className="text-[10px] text-slate-400">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={overlays[item.key]}
                    onChange={() => onToggleOverlay(item.key)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 独立分类：企业、高校与体育地标（默认不选中） */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setEntityLayersOpen((v) => !v)}
              className="flex items-center gap-1.5 text-left"
            >
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  entityLayersOpen ? 'rotate-0' : '-rotate-90'
                }`}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                企业、高校与体育地标
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  activeEntityCount > 0
                    ? 'bg-blue-500/15 text-blue-500'
                    : isDark
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {activeEntityCount}/{entityCategories.length}
              </span>
            </button>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onSetOverlaysBatch(entityKeys, true)}
                className="rounded-md bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-500 hover:bg-blue-500/25"
              >
                全选
              </button>
              <button
                type="button"
                onClick={() => onSetOverlaysBatch(entityKeys, false)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  isDark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                清空
              </button>
            </div>
          </div>

          {entityLayersOpen && (
            <div className="space-y-1.5">
              {entityCategories.map((cat) => (
                <label
                  key={cat.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 ${cardBaseClass}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs font-medium">{cat.labelZh}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        isDark
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {countsByCategory[cat.id] ?? 0}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={overlays[cat.id]}
                    onChange={() => onToggleOverlay(cat.id)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
