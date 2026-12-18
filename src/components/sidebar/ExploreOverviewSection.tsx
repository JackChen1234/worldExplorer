import React from 'react';
import { Layers, MapPin, Navigation } from 'lucide-react';
import type { HotspotRegion, MapEntity } from '../../types/map';
import { CATEGORY_META } from '../../data/categories';
import { HOTSPOT_REGIONS } from '../../data/states';

interface ExploreOverviewSectionProps {
  isDark: boolean;
  subCardClass: string;
  showViewportSection: boolean;
  enabledEntityLayerCount: number;
  viewportEntities: MapEntity[];
  onOpenLayersPanel: () => void;
  onSelectEntity: (entity: MapEntity) => void;
  onFlyToHotspot: (region: HotspotRegion) => void;
}

export const ExploreOverviewSection: React.FC<ExploreOverviewSectionProps> = ({
  isDark,
  subCardClass,
  showViewportSection,
  enabledEntityLayerCount,
  viewportEntities,
  onOpenLayersPanel,
  onSelectEntity,
  onFlyToHotspot,
}) => {
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const bodyMutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <>
      {showViewportSection &&
        (enabledEntityLayerCount === 0 ? (
          <div
            className={`rounded-2xl border p-3.5 ${
              isDark
                ? 'border-blue-500/30 bg-blue-500/10 text-slate-200'
                : 'border-blue-200/90 bg-gradient-to-br from-blue-50/90 to-sky-50/70 text-slate-800 shadow-xs'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold">尚未开启地标图层</div>
                <p className={`mt-1 text-[11px] leading-relaxed ${bodyMutedText}`}>
                  可在右上角「图层」中按需勾选知名企业、高校或体育球队，或直接搜索（快捷键 Ctrl+K / /）。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenLayersPanel}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-blue-500"
            >
              <Layers className="h-3.5 w-3.5" />
              打开图层面板
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={`flex items-center gap-1.5 text-xs font-semibold tracking-wide ${mutedText}`}>
                <MapPin className="h-3.5 w-3.5 text-blue-500" />
                当前视野地标 ({viewportEntities.length})
              </span>
              {viewportEntities.length > 12 && (
                <span className={`text-[10px] ${mutedText}`}>显示前 12 项</span>
              )}
            </div>
            {viewportEntities.length === 0 ? (
              <div
                className={`rounded-xl border px-3 py-2.5 text-[11px] ${bodyMutedText} ${subCardClass}`}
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
                        : 'hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/80"
                        style={{ backgroundColor: ent.color }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">
                          {ent.nameZh}
                        </div>
                        <div className={`truncate text-[10px] ${mutedText}`}>
                          {CATEGORY_META[ent.category].labelZh} · {ent.city}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

      {/* 热门探索区域快捷跳转 */}
      <div>
        <div className={`mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide ${mutedText}`}>
          <Navigation className="h-3.5 w-3.5 text-blue-500" />
          全球热门探索区域
        </div>
        <div className="grid grid-cols-1 gap-2">
          {HOTSPOT_REGIONS.map((region) => (
            <button
              key={region.id}
              type="button"
              onClick={() => onFlyToHotspot(region)}
              className={`group rounded-xl border p-3 text-left transition ${subCardClass} ${
                isDark
                  ? 'hover:border-blue-500/50 hover:bg-slate-800/60'
                  : 'hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold transition-colors group-hover:text-blue-600">
                  {region.nameZh}
                </span>
                <span className={`shrink-0 text-[10px] font-medium ${mutedText}`}>
                  {region.nameEn}
                </span>
              </div>
              <div className={`mt-1 text-[11px] leading-relaxed ${bodyMutedText}`}>
                {region.description}
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
