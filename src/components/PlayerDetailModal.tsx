import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, DollarSign, X } from 'lucide-react';
import type { LayerCategory, PlayerOverview, RosterPlayer } from '../types/map';
import { fetchPlayerStats, formatSalaryUsd } from '../services/sportsService';

interface PlayerDetailModalProps {
  isDark: boolean;
  player: RosterPlayer | null;
  category: LayerCategory;
  entityId?: string;
  onClose: () => void;
}

export const PlayerDetailModal: React.FC<PlayerDetailModalProps> = ({
  isDark,
  player,
  category,
  entityId,
  onClose,
}) => {
  const [overview, setOverview] = useState<PlayerOverview | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!player) {
      setOverview(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetchPlayerStats(category, player.id, entityId).then((res) => {
      if (!cancelled) {
        setOverview(res);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [player, category, entityId]);

  if (!player) return null;

  const salary = overview?.salary ?? player.salary;
  const subBoxClass = isDark
    ? 'border-slate-800 bg-slate-950/60'
    : 'border-slate-200 bg-slate-50';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
          isDark
            ? 'border-slate-700/80 bg-slate-900 text-slate-100'
            : 'border-slate-200 bg-white text-slate-800'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {player.headshot || overview?.headshot ? (
              <img
                src={player.headshot || overview?.headshot}
                alt={player.fullName}
                className={`h-14 w-14 rounded-full border object-cover ${
                  isDark
                    ? 'border-slate-700 bg-slate-800'
                    : 'border-slate-200 bg-slate-100'
                }`}
              />
            ) : (
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold ${
                  isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                #{player.jersey || '?'}
              </div>
            )}
            <div>
              <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {player.fullName}
              </h3>
              <div className={`mt-0.5 flex flex-wrap items-center gap-2 text-xs ${mutedText}`}>
                {player.jersey && <span>#{player.jersey}</span>}
                {(overview?.position || player.position) && (
                  <span>{overview?.position || player.position}</span>
                )}
                {player.height && <span>{player.height}</span>}
                {player.weight && <span>{player.weight}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1 transition ${
              isDark
                ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 伤病状态 */}
        {player.injuryStatus && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
              isDark
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                : 'border-amber-300 bg-amber-50 text-amber-800'
            }`}
          >
            <AlertTriangle
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                isDark ? 'text-amber-400' : 'text-amber-600'
              }`}
            />
            <div>
              <div className="font-semibold">伤病状态：{player.injuryStatus}</div>
              {player.injuryDetail && (
                <div
                  className={`mt-0.5 text-[11px] ${
                    isDark ? 'text-amber-200/80' : 'text-amber-700'
                  }`}
                >
                  {player.injuryDetail}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 薪资 */}
        <div
          className={`mt-3 flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs ${subBoxClass}`}
        >
          <span className={`flex items-center gap-1.5 ${mutedText}`}>
            <DollarSign
              className={`h-3.5 w-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}
            />
            合约薪资
          </span>
          <span
            className={`font-mono font-semibold ${
              isDark ? 'text-emerald-300' : 'text-emerald-700'
            }`}
          >
            {formatSalaryUsd(salary)}
          </span>
        </div>

        {/* 赛季技术统计 */}
        <div className="mt-4">
          <div
            className={`mb-2 flex items-center gap-1.5 text-xs font-semibold ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            <Activity className={`h-3.5 w-3.5 ${isDark ? 'text-sky-400' : 'text-blue-600'}`} />
            赛季技术统计
          </div>

          {loading ? (
            <div className={`rounded-xl border py-6 text-center text-xs ${subBoxClass} ${mutedText}`}>
              正在从 ESPN 获取球员数据...
            </div>
          ) : overview?.statsSummary?.length ? (
            <div className="grid grid-cols-4 gap-2">
              {overview.statsSummary.map((st) => (
                <div
                  key={st.label}
                  className={`rounded-xl border p-2 text-center ${subBoxClass}`}
                >
                  <div className={`text-[10px] ${mutedText}`}>{st.label}</div>
                  <div
                    className={`mt-0.5 font-mono text-sm font-bold ${
                      isDark ? 'text-slate-100' : 'text-slate-800'
                    }`}
                  >
                    {st.value}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`rounded-xl border py-5 text-center text-xs ${subBoxClass} ${mutedText}`}>
              暂无公开赛季技术统计
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
