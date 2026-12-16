import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, DollarSign, X } from 'lucide-react';
import type { LayerCategory, PlayerOverview, RosterPlayer } from '../types/map';
import { fetchPlayerStats, formatSalaryUsd } from '../services/sportsService';

interface PlayerDetailModalProps {
  player: RosterPlayer | null;
  category: LayerCategory;
  entityId?: string;
  onClose: () => void;
}

export const PlayerDetailModal: React.FC<PlayerDetailModalProps> = ({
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {player.headshot || overview?.headshot ? (
              <img
                src={player.headshot || overview?.headshot}
                alt={player.fullName}
                className="h-14 w-14 rounded-full border border-slate-700 bg-slate-800 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-lg font-bold text-slate-300">
                #{player.jersey || '?'}
              </div>
            )}
            <div>
              <h3 className="text-base font-bold text-white">{player.fullName}</h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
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
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 伤病状态 */}
        {player.injuryStatus && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <div className="font-semibold">伤病状态：{player.injuryStatus}</div>
              {player.injuryDetail && (
                <div className="mt-0.5 text-[11px] text-amber-200/80">
                  {player.injuryDetail}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 薪资 */}
        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 text-slate-400">
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
            合约薪资
          </span>
          <span className="font-mono font-semibold text-emerald-300">
            {formatSalaryUsd(salary)}
          </span>
        </div>

        {/* 赛季技术统计 */}
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Activity className="h-3.5 w-3.5 text-sky-400" />
            赛季技术统计
          </div>

          {loading ? (
            <div className="rounded-xl bg-slate-950/60 py-6 text-center text-xs text-slate-400">
              正在从 ESPN 获取球员数据...
            </div>
          ) : overview?.statsSummary?.length ? (
            <div className="grid grid-cols-4 gap-2">
              {overview.statsSummary.map((st) => (
                <div
                  key={st.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-2 text-center"
                >
                  <div className="text-[10px] text-slate-400">{st.label}</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-slate-100">
                    {st.value}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-slate-950/60 py-5 text-center text-xs text-slate-500">
              暂无公开赛季技术统计
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
