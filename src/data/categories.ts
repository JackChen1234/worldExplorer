import type { BaseMapStyleId, LayerCategory } from '../types/map';

export interface CategoryMeta {
  id: LayerCategory;
  labelZh: string;
  labelEn: string;
  color: string;
  lightBadgeClass: string;
  darkBadgeClass: string;
  supportsSportsApi?: boolean;
}

export const CATEGORY_META: Record<LayerCategory, CategoryMeta> = {
  company: {
    id: 'company',
    labelZh: '知名企业',
    labelEn: 'Companies',
    color: '#2563eb',
    lightBadgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    darkBadgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  university: {
    id: 'university',
    labelZh: '知名高校',
    labelEn: 'Universities',
    color: '#7c3aed',
    lightBadgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    darkBadgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
  nba: {
    id: 'nba',
    labelZh: 'NBA 球队',
    labelEn: 'NBA',
    color: '#ea580c',
    lightBadgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    darkBadgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    supportsSportsApi: true,
  },
  wnba: {
    id: 'wnba',
    labelZh: 'WNBA 球队',
    labelEn: 'WNBA',
    color: '#db2777',
    lightBadgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
    darkBadgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
    supportsSportsApi: true,
  },
  nfl: {
    id: 'nfl',
    labelZh: 'NFL 橄榄球',
    labelEn: 'NFL',
    color: '#16a34a',
    lightBadgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    darkBadgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    supportsSportsApi: true,
  },
  mlb: {
    id: 'mlb',
    labelZh: 'MLB 棒球',
    labelEn: 'MLB',
    color: '#dc2626',
    lightBadgeClass: 'bg-red-50 text-red-700 border-red-200',
    darkBadgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
    supportsSportsApi: true,
  },
  nhl: {
    id: 'nhl',
    labelZh: 'NHL 冰球',
    labelEn: 'NHL',
    color: '#0891b2',
    lightBadgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    darkBadgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    supportsSportsApi: true,
  },
  football: {
    id: 'football',
    labelZh: '欧洲/国际足球',
    labelEn: 'Football',
    color: '#0d9488',
    lightBadgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    darkBadgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    supportsSportsApi: true,
  },
  cba: {
    id: 'cba',
    labelZh: 'CBA / NBL 篮球',
    labelEn: 'CBA',
    color: '#d97706',
    lightBadgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    darkBadgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  csl: {
    id: 'csl',
    labelZh: '中超联赛',
    labelEn: 'CSL',
    color: '#15803d',
    lightBadgeClass: 'bg-green-50 text-green-700 border-green-200',
    darkBadgeClass: 'bg-green-500/15 text-green-300 border-green-500/30',
  },
};

export interface BaseMapOption {
  id: BaseMapStyleId;
  nameZh: string;
  nameEn: string;
  desc: string;
  tileUrl: string;
  maxzoom: number;
  isDark: boolean;
  previewGradient: string;
}

export const BASE_MAP_OPTIONS: BaseMapOption[] = [
  {
    id: '3d-city',
    nameZh: '3D 城市',
    nameEn: 'Topo & 3D',
    desc: '配合 OpenFreeMap 3D 建筑白模呈现立体城市',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    maxzoom: 18,
    isDark: false,
    previewGradient: 'from-emerald-400 via-teal-300 to-sky-400',
  },
  {
    id: 'street',
    nameZh: '街景详图',
    nameEn: 'World Street',
    desc: '清晰街道与门牌展示',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    maxzoom: 18,
    isDark: false,
    previewGradient: 'from-amber-200 via-orange-200 to-rose-200',
  },
  {
    id: 'satellite',
    nameZh: '卫星影像',
    nameEn: 'World Imagery',
    desc: '真实航拍地貌与体育场馆俯瞰',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxzoom: 18,
    isDark: true,
    previewGradient: 'from-blue-900 via-indigo-800 to-emerald-800',
  },
  {
    id: 'dark',
    nameZh: '深色科技',
    nameEn: 'Dark Canvas',
    desc: '高对比度暗色数据可视化',
    tileUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maxzoom: 16,
    isDark: true,
    previewGradient: 'from-slate-900 via-slate-800 to-indigo-950',
  },
];
