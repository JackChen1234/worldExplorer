import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  MapPin,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  MapEntity,
  RosterPlayer,
  StandingEntry,
  TeamScheduleGame,
} from '../types/map';
import {
  fetchLeagueStandings,
  fetchTeamRoster,
  fetchTeamSchedule,
  resolveEspnLeaguePath,
} from '../services/sportsService';
import { PlayerDetailModal } from './PlayerDetailModal';

interface TeamSeasonPanelProps {
  entity: MapEntity;
  allEntities: MapEntity[];
  activeMatchupId: string | null;
  onSelectMatchupOpponent: (
    gameId: string,
    opponentEntity: MapEntity | null
  ) => void;
  onFocusEntity: (entity: MapEntity) => void;
}

type SeasonTab = 'completed' | 'upcoming' | 'roster' | 'standings';

export const TeamSeasonPanel: React.FC<TeamSeasonPanelProps> = ({
  entity,
  allEntities,
  activeMatchupId,
  onSelectMatchupOpponent,
  onFocusEntity,
}) => {
  const [tab, setTab] = useState<SeasonTab>('completed');
  const [schedule, setSchedule] = useState<TeamScheduleGame[]>([]);
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [standings, setStandings] = useState<StandingEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const [playerQuery, setPlayerQuery] = useState('');
  const [injuredOnly, setInjuredOnly] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<RosterPlayer | null>(null);

  const supportsEspn = Boolean(resolveEspnLeaguePath(entity.category, entity.id));

  useEffect(() => {
    if (!supportsEspn) return;
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetchTeamSchedule(entity, allEntities),
      fetchTeamRoster(entity),
      fetchLeagueStandings(entity.category, allEntities, entity.id),
    ]).then(([sch, ros, std]) => {
      if (cancelled) return;
      setSchedule(sch);
      setRoster(ros);
      setStandings(std);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [entity, allEntities, supportsEspn]);

  const completedGames = useMemo(
    () => schedule.filter((g) => g.status === 'post').reverse(),
    [schedule]
  );

  const upcomingGames = useMemo(
    () => schedule.filter((g) => g.status !== 'post'),
    [schedule]
  );

  const filteredRoster = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    return roster.filter((p) => {
      if (injuredOnly && !p.injuryStatus) return false;
      if (
        q &&
        !p.fullName.toLowerCase().includes(q) &&
        !(p.position || '').toLowerCase().includes(q) &&
        !(p.jersey || '').includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [roster, playerQuery, injuredOnly]);

  if (!supportsEspn) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
        当前联赛（{entity.subCategory}）暂未接入 ESPN 实时赛程接口。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 4 个子标签 */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
        {[
          { id: 'completed' as const, label: '已结束', icon: Calendar },
          { id: 'upcoming' as const, label: '即将开赛', icon: Calendar },
          { id: 'roster' as const, label: '阵容', icon: Users },
          { id: 'standings' as const, label: '排名', icon: Trophy },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg py-1.5 text-[11px] font-medium transition ${
                active
                  ? 'bg-sky-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 py-6 text-center text-xs text-slate-400">
          正在加载 ESPN 赛季数据...
        </div>
      ) : (
        <>
          {(tab === 'completed' || tab === 'upcoming') && (
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {(tab === 'completed' ? completedGames : upcomingGames).length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-500">
                  暂无比赛数据
                </div>
              ) : (
                (tab === 'completed' ? completedGames : upcomingGames).map((g) => {
                  const matched = g.matchedEntityId
                    ? allEntities.find((e) => e.id === g.matchedEntityId) ?? null
                    : null;
                  const isArcActive = activeMatchupId === g.id;

                  return (
                    <div
                      key={g.id}
                      onClick={() =>
                        onSelectMatchupOpponent(isArcActive ? '' : g.id, isArcActive ? null : matched)
                      }
                      className={`cursor-pointer rounded-xl border p-2.5 text-xs transition ${
                        isArcActive
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{new Date(g.date).toLocaleDateString('zh-CN')}</span>
                        <span className="text-sky-400">{g.statusText}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <div className="font-medium text-slate-100">
                          {g.isHome ? 'vs' : '@'} {g.opponentName} ({g.opponentAbbr})
                        </div>
                        {g.status === 'post' && (
                          <div className="font-mono font-bold text-slate-100">
                            {g.teamScore} - {g.opponentScore}
                          </div>
                        )}
                      </div>
                      {matched && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-300">
                          <MapPin className="h-3 w-3" />
                          {isArcActive ? '已绘制主客场大圆弧线' : '点击绘制对阵弧线'}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'roster' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={playerQuery}
                    onChange={(e) => setPlayerQuery(e.target.value)}
                    placeholder="搜索球员姓名/位置/号码"
                    className="w-full bg-transparent text-xs text-slate-100 outline-none placeholder:text-slate-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setInjuredOnly((v) => !v)}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] ${
                    injuredOnly
                      ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400'
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  仅看伤病
                </button>
              </div>

              <div className="max-h-[240px] space-y-1.5 overflow-y-auto pr-1">
                {filteredRoster.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-500">
                    无匹配球员
                  </div>
                ) : (
                  filteredRoster.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlayer(p)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/50 px-2.5 py-2 text-left hover:border-slate-700 hover:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 text-center font-mono text-xs font-bold text-slate-400">
                          #{p.jersey || '-'}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-slate-100">
                            {p.fullName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {p.position || '-'} {p.height ? `· ${p.height}` : ''}
                          </div>
                        </div>
                      </div>
                      {p.injuryStatus && (
                        <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                          {p.injuryStatus}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'standings' && (
            <div className="max-h-[260px] space-y-1 overflow-y-auto pr-1">
              {standings.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-500">
                  暂无排名数据
                </div>
              ) : (
                standings.slice(0, 20).map((row, idx) => {
                  const matched = row.matchedEntityId
                    ? allEntities.find((e) => e.id === row.matchedEntityId)
                    : undefined;
                  const isCurrent = matched?.id === entity.id;
                  return (
                    <div
                      key={`${row.teamAbbr}-${idx}`}
                      onClick={() => matched && onFocusEntity(matched)}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                        isCurrent
                          ? 'border border-sky-500/50 bg-sky-500/15 text-sky-200'
                          : 'bg-slate-950/50 text-slate-300'
                      } ${matched ? 'cursor-pointer hover:bg-slate-800/80' : ''}`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-5 font-mono text-[11px] text-slate-500">
                          {row.rank ?? idx + 1}
                        </span>
                        <span className="truncate font-medium">{row.teamName}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400">
                        {row.wins}W-{row.losses}L
                        {row.winPct ? ` (${row.winPct})` : ''}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      <PlayerDetailModal
        player={selectedPlayer}
        category={entity.category}
        entityId={entity.id}
        onClose={() => setSelectedPlayer(null)}
      />
    </div>
  );
};
