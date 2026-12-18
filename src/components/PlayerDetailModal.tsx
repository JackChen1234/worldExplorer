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
                {player.age !== undefined && (
                  <span>
                    {player.age} 岁
                    {player.experience !== undefined ? ` · ${player.experience} 年球龄` : ''}
                  </span>
                )}
              </div>
              {(player.college || player.birthPlace) && (
                <div className={`mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] ${mutedText}`}>
                  {player.college && <span>院校：{player.college}</span>}
                  {player.birthPlace && <span>出生地：{player.birthPlace}</span>}
                </div>
              )}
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
        {(player.injuryInfo || player.injuryStatus) && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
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
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  伤病状态：{player.injuryInfo?.statusZh ?? player.injuryStatus}
                </span>
                {player.injuryInfo?.updatedAt && (
                  <span className={`text-[10px] ${isDark ? 'text-amber-200/70' : 'text-amber-700/80'}`}>
                    更新于 {player.injuryInfo.updatedAt}
                  </span>
                )}
              </div>
              {(player.injuryInfo?.part || player.injuryInfo?.returnDate) && (
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                  {player.injuryInfo.part && (
                    <span>
                      部位：{player.injuryInfo.part}
                      {player.injuryInfo.detail ? ` (${player.injuryInfo.detail})` : ''}
                    </span>
                  )}
                  {player.injuryInfo.returnDate && (
                    <span>预计复出：{player.injuryInfo.returnDate}</span>
                  )}
                </div>
              )}
              {(player.injuryInfo?.longComment ||
                player.injuryInfo?.shortComment ||
                player.injuryDetail) && (
                <div
                  className={`text-[11px] leading-relaxed ${
                    isDark ? 'text-amber-200/80' : 'text-amber-700'
                  }`}
                >
                  {player.injuryInfo?.longComment ??
                    player.injuryInfo?.shortComment ??
                    player.injuryDetail}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 合同与薪资 */}
        <div className={`mt-3 rounded-xl border px-3 py-2.5 text-xs ${subBoxClass}`}>
          <div className="flex items-center justify-between">
            <span className={`flex items-center gap-1.5 ${mutedText}`}>
              <DollarSign
                className={`h-3.5 w-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}
              />
              {player.contracts?.length ? '合同与年薪明细' : '合约薪资'}
            </span>
            <span
              className={`font-mono font-semibold ${
                isDark ? 'text-emerald-300' : 'text-emerald-700'
              }`}
            >
              {formatSalaryUsd(salary)}
            </span>
          </div>
          {player.contracts && player.contracts.length > 1 && (
            <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-500/20 pt-2">
              {player.contracts.slice(0, 5).map((c) => (
                <div
                  key={c.year}
                  className={`flex items-center justify-between rounded-lg px-2 py-1 text-[11px] ${
                    isDark ? 'bg-slate-900/80 text-slate-300' : 'bg-white text-slate-700'
                  }`}
                >
                  <span className={mutedText}>{c.year} 赛季</span>
                  <span className="font-mono font-medium">
                    ${(c.salary / 1_000_000).toFixed(2)}M
                  </span>
                </div>
              ))}
            </div>
          )}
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
