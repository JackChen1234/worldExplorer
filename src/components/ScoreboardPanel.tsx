import React, { useEffect, useState } from 'react';
import { MapPin, Trophy, X } from 'lucide-react';
import type {
  LayerCategory,
  MapEntity,
  ScoreboardGame,
  StandingEntry,
} from '../types/map';
import {
  fetchLeagueScoreboard,
  fetchLeagueStandings,
} from '../services/sportsService';

interface ScoreboardPanelProps {
  isDark: boolean;
  onClose: () => void;
  allEntities: MapEntity[];
  onSelectEntity: (entity: MapEntity) => void;
}

const SPORTS_TABS: Array<{ id: LayerCategory; label: string }> = [
  { id: 'nba', label: 'NBA' },
  { id: 'football', label: '国际足球' },
  { id: 'nfl', label: 'NFL' },
  { id: 'nhl', label: 'NHL' },
  { id: 'wnba', label: 'WNBA' },
  { id: 'mlb', label: 'MLB' },
];

export const ScoreboardPanel: React.FC<ScoreboardPanelProps> = ({
  isDark,
  onClose,
  allEntities,
  onSelectEntity,
}) => {
  const [league, setLeague] = useState<LayerCategory>('nba');
  const [view, setView] = useState<'scoreboard' | 'standings'>('scoreboard');
  const [games, setGames] = useState<ScoreboardGame[]>([]);
  const [standings, setStandings] = useState<StandingEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    if (view === 'scoreboard') {
      fetchLeagueScoreboard(league, allEntities).then((res) => {
        if (!cancelled) {
          setGames(res);
          setLoading(false);
        }
      });
    } else {
      fetchLeagueStandings(league, allEntities).then((res) => {
        if (!cancelled) {
          setStandings(res);
          setLoading(false);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [league, view, allEntities]);

  const locateById = (id?: string) => {
    if (!id) return;
    const target = allEntities.find((e) => e.id === id);
    if (target) onSelectEntity(target);
  };

  const panelClass = isDark
    ? 'border-slate-700/80 bg-slate-900/95 text-slate-100'
    : 'border-slate-200/90 bg-white/95 text-slate-800';

  return (
    <div
      className={`flex max-h-[calc(100vh-110px)] w-[calc(100vw-2rem)] sm:w-[360px] flex-col rounded-2xl border shadow-2xl backdrop-blur-xl ${panelClass}`}
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-100">
          <Trophy className="h-4 w-4 text-amber-400" />
          职业体育赛事中心
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 联赛切换 */}
      <div className="flex gap-1 overflow-x-auto border-b border-white/[0.08] px-3 py-2">
        {SPORTS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setLeague(t.id)}
            className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              league === t.id
                ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 视图切换：scoreboard vs standings */}
      <div className="grid grid-cols-2 gap-1 p-3 pb-1">
        <button
          type="button"
          onClick={() => setView('scoreboard')}
          className={`rounded-lg py-1.5 text-xs font-medium ${
            view === 'scoreboard'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          实时 / 近期比分
        </button>
        <button
          type="button"
          onClick={() => setView('standings')}
          className={`rounded-lg py-1.5 text-xs font-medium ${
            view === 'standings'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          分区积分榜
        </button>
      </div>

      {/* 内容列表 */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {loading ? (
          <div className="py-10 text-center text-xs text-slate-400">
            正在同步 ESPN 联赛数据...
          </div>
        ) : view === 'scoreboard' ? (
          games.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              当前暂无赛程或休赛期
            </div>
          ) : (
            games.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{new Date(g.date).toLocaleDateString('zh-CN')}</span>
                  <span
                    className={
                      g.status === 'in' ? 'font-semibold text-emerald-400' : 'text-sky-400'
                    }
                  >
                    {g.statusText}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      disabled={!g.awayEntityId}
                      onClick={() => locateById(g.awayEntityId)}
                      className={`flex items-center gap-1.5 font-medium ${
                        g.awayEntityId
                          ? 'text-slate-100 hover:text-sky-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {g.awayEntityId && <MapPin className="h-3 w-3 text-sky-400" />}
                      {g.awayTeam} ({g.awayAbbr})
                    </button>
                    <span className="font-mono text-sm font-bold text-white">
                      {g.awayScore}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      disabled={!g.homeEntityId}
                      onClick={() => locateById(g.homeEntityId)}
                      className={`flex items-center gap-1.5 font-medium ${
                        g.homeEntityId
                          ? 'text-slate-100 hover:text-sky-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {g.homeEntityId && <MapPin className="h-3 w-3 text-sky-400" />}
                      {g.homeTeam} ({g.homeAbbr})
                    </button>
                    <span className="font-mono text-sm font-bold text-white">
                      {g.homeScore}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )
        ) : standings.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            暂无积分榜数据
          </div>
        ) : (
          standings.map((row, i) => (
            <div
              key={`${row.teamAbbr}-${i}`}
              onClick={() => locateById(row.matchedEntityId)}
              className={`flex items-center justify-between rounded-xl border border-slate-800/70 bg-slate-950/60 px-3 py-2 text-xs ${
                row.matchedEntityId
                  ? 'cursor-pointer hover:border-sky-500/50 hover:bg-slate-800/60'
                  : ''
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <span className="w-5 font-mono text-slate-500">
                  {row.rank ?? i + 1}
                </span>
                <span className="truncate font-medium text-slate-100">
                  {row.teamName}
                </span>
                {row.matchedEntityId && (
                  <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
                )}
              </div>
              <span className="shrink-0 font-mono text-slate-300">
                {row.wins}-{row.losses}
                {row.winPct ? ` (${row.winPct})` : ''}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
