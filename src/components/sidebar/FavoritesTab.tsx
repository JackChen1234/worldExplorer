import React, { useState } from 'react';
import { Download, Route, Star, Trash2, Upload } from 'lucide-react';
import type { MapEntity, SavedPlace } from '../../types/map';

interface FavoritesTabProps {
  isDark: boolean;
  allEntities: MapEntity[];
  favorites: string[];
  savedPlaces: SavedPlace[];
  showFavoritesRoute: boolean;
  onToggleFavoritesRoute: () => void;
  onToggleFavoriteEntity: (id: string) => void;
  onSelectEntity: (entity: MapEntity) => void;
  onFlyToCoords: (lat: number, lng: number, zoom?: number) => void;
  onUpdateSavedPlace: (place: SavedPlace) => void;
  onDeleteSavedPlace: (id: string) => void;
  onImportSavedPlaces: (places: SavedPlace[]) => void;
}

export const FavoritesTab: React.FC<FavoritesTabProps> = ({
  isDark,
  allEntities,
  favorites,
  savedPlaces,
  showFavoritesRoute,
  onToggleFavoritesRoute,
  onToggleFavoriteEntity,
  onSelectEntity,
  onFlyToCoords,
  onUpdateSavedPlace,
  onDeleteSavedPlace,
  onImportSavedPlaces,
}) => {
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editRating, setEditRating] = useState<number>(5);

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

  const toolBtnClass = isDark
    ? 'border-slate-700 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';

  const cardClass = isDark
    ? 'border-slate-800 bg-slate-950/60'
    : 'border-slate-200 bg-slate-50/90';

  const emptyBoxClass = isDark
    ? 'border-slate-800 text-slate-500'
    : 'border-slate-200 text-slate-400';

  const inputClass = isDark
    ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500'
    : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400';

  return (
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
              : toolBtnClass
          }`}
        >
          <Route className="h-3.5 w-3.5" />
          {showFavoritesRoute ? '隐藏收藏路线' : '串联收藏路线'}
        </button>

        <button
          type="button"
          onClick={handleExportJson}
          className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition ${toolBtnClass}`}
        >
          <Download className="h-3.5 w-3.5" />
          导出 JSON
        </button>

        <label
          className={`flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition ${toolBtnClass}`}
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
          <div className={`rounded-xl border border-dashed py-4 text-center text-xs ${emptyBoxClass}`}>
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
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${cardClass}`}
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
          <div className={`rounded-xl border border-dashed py-4 text-center text-xs ${emptyBoxClass}`}>
            点击地图任意位置并点击「收藏地点」即可保存
          </div>
        ) : (
          <div className="space-y-2">
            {savedPlaces.map((place) => {
              const isEditing = editingPlaceId === place.id;
              return (
                <div key={place.id} className={`rounded-xl border p-3 text-xs ${cardClass}`}>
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
                        className={`w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-blue-500 ${inputClass}`}
                      />
                      <input
                        type="text"
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        placeholder="标签（逗号分隔）"
                        className={`w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-blue-500 ${inputClass}`}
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
  );
};
