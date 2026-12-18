import React from 'react';
import { Bookmark } from 'lucide-react';
import type { ReverseLookupResult, StateInfo, WeatherInfo } from '../../types/map';

interface PlaceAndStateDetailProps {
  isDark: boolean;
  subCardClass: string;
  searchedPlace: ReverseLookupResult | null;
  selectedState: StateInfo | null;
  weather: WeatherInfo | null;
  localTime: { labelZh: string; timeText: string } | null;
  onSaveSearchedPlace: (place: ReverseLookupResult) => void;
}

export const PlaceAndStateDetail: React.FC<PlaceAndStateDetailProps> = ({
  isDark,
  subCardClass,
  searchedPlace,
  selectedState,
  weather,
  localTime,
  onSaveSearchedPlace,
}) => {
  if (searchedPlace) {
    return (
      <div className={`rounded-2xl border p-4 space-y-3 ${subCardClass}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                isDark
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {searchedPlace.placeType || '地理坐标'}
            </span>
            <h2 className="mt-1.5 text-base font-bold">{searchedPlace.name}</h2>
            <div
              className={`mt-0.5 text-xs ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {searchedPlace.subtitle}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSaveSearchedPlace(searchedPlace)}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-blue-500"
          >
            <Bookmark className="h-3.5 w-3.5" />
            收藏地点
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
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
              当地天气
            </div>
            <div
              className={`mt-0.5 ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              {weather
                ? `${weather.emoji} ${weather.temperature}°C · ${weather.labelZh}`
                : '查询中...'}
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
              className={`text-[10px] ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {localTime?.labelZh}
            </div>
            <div
              className={`mt-0.5 font-mono ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              {localTime?.timeText}
            </div>
          </div>
        </div>

        {searchedPlace.wikiSummary && (
          <div
            className={`rounded-xl border p-3 text-xs leading-relaxed ${
              isDark
                ? 'border-slate-800 bg-slate-900/60 text-slate-300'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <div
              className={`mb-1 text-[11px] font-semibold ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              维基百科简介
            </div>
            {searchedPlace.wikiSummary}
          </div>
        )}
      </div>
    );
  }

  if (selectedState) {
    return (
      <div className={`rounded-2xl border p-4 space-y-2 ${subCardClass}`}>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            isDark
              ? 'bg-indigo-500/20 text-indigo-300'
              : 'bg-indigo-100 text-indigo-700'
          }`}
        >
          美国行政区 · {selectedState.code}
        </span>
        <h2 className="text-lg font-bold">
          {selectedState.nameZh} ({selectedState.nameEn})
        </h2>
        <div
          className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
        >
          首府：{selectedState.capitalZh} ({selectedState.capital})
        </div>
        {localTime && (
          <div
            className={`text-xs ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            当地时间：{localTime.timeText} ({localTime.labelZh})
          </div>
        )}
      </div>
    );
  }

  return null;
};
