import React, { useEffect, useRef, useState } from 'react';
import {
  CloudSun,
  Copy,
  MapPin,
  Pentagon,
  Ruler,
  X,
} from 'lucide-react';
import type { SavedPlace } from '../types/map';

export interface MapContextMenuState {
  x: number;
  y: number;
  lat: number;
  lng: number;
}

interface MapContextMenuProps {
  isDark: boolean;
  menu: MapContextMenuState | null;
  onClose: () => void;
  onStartCustomMarker: (lat: number, lng: number) => void;
  onStartMeasureDistance: (lat: number, lng: number) => void;
  onStartMeasureArea: (lat: number, lng: number) => void;
  onInspectLocation: (lat: number, lng: number) => void;
  onCopyCoords: (lat: number, lng: number) => void;
}

export const MapContextMenu: React.FC<MapContextMenuProps> = ({
  isDark,
  menu,
  onClose,
  onStartCustomMarker,
  onStartMeasureDistance,
  onStartMeasureArea,
  onInspectLocation,
  onCopyCoords,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const handleOutsideMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, [menu, onClose]);

  if (!menu) return null;

  const menuWidth = 216;
  const menuHeight = 236;
  const left = Math.min(menu.x, Math.max(8, window.innerWidth - menuWidth - 8));
  const top = Math.min(menu.y, Math.max(8, window.innerHeight - menuHeight - 8));

  const surfaceClass = isDark
    ? 'border-slate-700/90 bg-slate-900/95 text-slate-100'
    : 'border-slate-200/90 bg-white/95 text-slate-800';

  const itemHoverClass = isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100';

  const actions = [
    {
      label: '在此添加自定义标点',
      icon: <MapPin className="h-3.5 w-3.5 text-amber-500" />,
      onClick: () => onStartCustomMarker(menu.lat, menu.lng),
    },
    {
      label: '从此处开始测距',
      icon: <Ruler className="h-3.5 w-3.5 text-blue-500" />,
      onClick: () => onStartMeasureDistance(menu.lat, menu.lng),
    },
    {
      label: '从此处开始测面积',
      icon: <Pentagon className="h-3.5 w-3.5 text-violet-500" />,
      onClick: () => onStartMeasureArea(menu.lat, menu.lng),
    },
    {
      label: '查看此处天气与地址',
      icon: <CloudSun className="h-3.5 w-3.5 text-emerald-500" />,
      onClick: () => onInspectLocation(menu.lat, menu.lng),
    },
    {
      label: '复制经纬度',
      icon: <Copy className="h-3.5 w-3.5 text-slate-400" />,
      onClick: () => onCopyCoords(menu.lat, menu.lng),
    },
  ];

  return (
    <div
      ref={menuRef}
      style={{ left, top, width: menuWidth }}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed z-50 overflow-hidden rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl ${surfaceClass}`}
    >
      <div
        className={`mb-1 flex items-center justify-between border-b px-2.5 py-1.5 font-mono text-[10px] ${
          isDark
            ? 'border-slate-800 text-slate-400'
            : 'border-slate-200/80 text-slate-500'
        }`}
      >
        <span>
          {menu.lat.toFixed(4)}, {menu.lng.toFixed(4)}
        </span>
        <button
          type="button"
          onClick={onClose}
          className={`rounded p-0.5 ${
            isDark ? 'hover:text-slate-200' : 'hover:text-slate-800'
          }`}
          title="关闭菜单"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          onClick={() => {
            action.onClick();
            onClose();
          }}
          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${itemHoverClass}`}
        >
          {action.icon}
          {action.label}
        </button>
      ))}
    </div>
  );
};

const MARKER_COLORS = [
  { label: '琥珀黄', value: '#f59e0b' },
  { label: '珊瑚红', value: '#f43f5e' },
  { label: '翡翠绿', value: '#10b981' },
  { label: '海洋蓝', value: '#3b82f6' },
  { label: '紫罗兰', value: '#8b5cf6' },
];

interface CustomMarkerModalProps {
  isDark: boolean;
  coords: { lat: number; lng: number } | null;
  onClose: () => void;
  onSave: (place: SavedPlace) => void;
}

export const CustomMarkerModal: React.FC<CustomMarkerModalProps> = ({
  isDark,
  coords,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');
  const [color, setColor] = useState('#f59e0b');

  useEffect(() => {
    if (coords) {
      setName('');
      setNote('');
      setTags('');
      setColor('#f59e0b');
    }
  }, [coords]);

  if (!coords) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim() || '自定义标点';
    const parsedTags = tags
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean);

    onSave({
      id: `custom-${Date.now()}`,
      name: trimmed,
      subtitle: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
      lat: coords.lat,
      lng: coords.lng,
      placeType: '自定义标点',
      note: note.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      rating: 5,
      color,
    });
    onClose();
  };

  const panelClass = isDark
    ? 'border-slate-700 bg-slate-900 text-slate-100'
    : 'border-slate-200 bg-white text-slate-800';

  const inputClass = isDark
    ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500'
    : 'border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400';

  const cancelHoverClass = isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-100';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-sm rounded-2xl border p-4 shadow-2xl ${panelClass}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <MapPin className="h-4 w-4 text-amber-500" />
            添加自定义标点
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1 text-slate-400 ${cancelHoverClass}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className={`mb-3 rounded-xl border px-3 py-1.5 font-mono text-[11px] ${
            isDark
              ? 'border-slate-700/60 bg-slate-800/40 text-slate-400'
              : 'border-slate-200 bg-slate-50 text-slate-500'
          }`}
        >
          坐标：{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              标点名称
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：观景台、打卡点、客户总部..."
              className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputClass}`}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              备注说明（可选）
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="记录交通、营业时间或心得..."
              className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputClass}`}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              标签（可选，逗号分隔）
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="例如：美食, 景点, 出差"
              className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputClass}`}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              标点颜色
            </label>
            <div className="flex items-center gap-2">
              {MARKER_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  title={c.label}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    color === c.value
                      ? 'scale-110 border-white ring-2 ring-blue-500'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium text-slate-400 ${cancelHoverClass}`}
          >
            取消
          </button>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow hover:bg-blue-500"
          >
            保存标点
          </button>
        </div>
      </form>
    </div>
  );
};
