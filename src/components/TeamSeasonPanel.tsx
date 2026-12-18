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
  isDark: boolean;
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
  isDark,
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
  const [loadedScope, setLoadedScope] = useState<{
    entityId: string;
    schedule: boolean;
    roster: boolean;
    standings: boolean;
  }>({
    entityId: entity.id,
    schedule: false,
    roster: false,
    standings: false,
  });
  const [loading, setLoading] = useState(false);

  const [playerQuery, setPlayerQuery] = useState('');
  const [injuredOnly, setInjuredOnly] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<RosterPlayer | null>(null);

  const supportsEspn = Boolean(resolveEspnLeaguePath(entity.category, entity.id));

  // 切换球队时重置已加载状态，避免展示上一支球队残留数据
  useEffect(() => {
    setSchedule([]);
    setRoster([]);
    setStandings([]);
    setLoadedScope({
      entityId: entity.id,
      schedule: false,
      roster: false,
      standings: false,
    });
  }, [entity.id]);

  // 按当前 Tab 懒加载对应 ESPN 数据，避免一打开球队就同时发 4 个重接口
  useEffect(() => {
    if (!supportsEspn) return;
    const isSameEntity = loadedScope.entityId === entity.id;
    const needSchedule =
      (tab === 'completed' || tab === 'upcoming') &&
      (!isSameEntity || !loadedScope.schedule);
    const needRoster = tab === 'roster' && (!isSameEntity || !loadedScope.roster);
    const needStandings =
      tab === 'standings' && (!isSameEntity || !loadedScope.standings);

    if (!needSchedule && !needRoster && !needStandings) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);

    const run = async () => {
      if (needSchedule) {
        const sch = await fetchTeamSchedule(entity, allEntities, controller.signal);
        if (cancelled) return;
        setSchedule(sch);
        setLoadedScope((prev) => ({
          ...(prev.entityId === entity.id
            ? prev
            : { entityId: entity.id, schedule: false, roster: false, standings: false }),
          schedule: true,
        }));
      } else if (needRoster) {
        const ros = await fetchTeamRoster(entity, controller.signal);
        if (cancelled) return;
        setRoster(ros);
        setLoadedScope((prev) => ({
          ...(prev.entityId === entity.id
            ? prev
            : { entityId: entity.id, schedule: false, roster: false, standings: false }),
          roster: true,
        }));
      } else if (needStandings) {
        const std = await fetchLeagueStandings(
          entity.category,
          allEntities,
          entity.id,
          controller.signal
        );
        if (cancelled) return;
        setStandings(std);
        setLoadedScope((prev) => ({
          ...(prev.entityId === entity.id
            ? prev
            : { entityId: entity.id, schedule: false, roster: false, standings: false }),
          standings: true,
        }));
      }
      if (!cancelled) setLoading(false);
    };

    void run();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [entity, allEntities, supportsEspn, tab, loadedScope]);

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

  const boxClass = isDark
    ? 'border-slate-800 bg-slate-950/60'
    : 'border-slate-200 bg-slate-50/90';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const primaryText = isDark ? 'text-slate-100' : 'text-slate-800';

  if (!supportsEspn) {
    return (
      <div className={`rounded-xl border p-3 text-xs ${boxClass} ${mutedText}`}>
        当前联赛（{entity.subCategory}）暂未接入 ESPN 实时赛程接口。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 4 个子标签 */}
      <div
        className={`grid grid-cols-4 gap-1 rounded-xl border p-1 ${
          isDark
            ? 'border-slate-800 bg-slate-950/70'
            : 'border-slate-200 bg-slate-100/90'
        }`}
      >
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
                  ? isDark
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'bg-blue-600 text-white shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className={`rounded-xl border py-6 text-center text-xs ${boxClass} ${mutedText}`}>
          正在加载 ESPN 赛季数据...
        </div>
      ) : (
        <>
          {(tab === 'completed' || tab === 'upcoming') && (
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {(tab === 'completed' ? completedGames : upcomingGames).length === 0 ? (
                <div className={`py-4 text-center text-xs ${mutedText}`}>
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
                          ? isDark
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-amber-500 bg-amber-50'
                          : isDark
                            ? 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`flex items-center justify-between text-[11px] ${mutedText}`}>
                        <span>{new Date(g.date).toLocaleDateString('zh-CN')}</span>
                        <span className={isDark ? 'text-sky-400' : 'text-blue-600'}>
                          {g.statusText}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <div className={`font-medium ${primaryText}`}>
                          {g.isHome ? 'vs' : '@'} {g.opponentName} ({g.opponentAbbr})
                        </div>
                        {g.status === 'post' && (
                          <div className={`font-mono font-bold ${primaryText}`}>
                            {g.teamScore} - {g.opponentScore}
                          </div>
                        )}
                      </div>
                      {matched && (
                        <div
                          className={`mt-1 flex items-center gap-1 text-[10px] ${
                            isDark ? 'text-amber-300' : 'text-amber-600'
                          }`}
                        >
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
                <div
                  className={`flex flex-1 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                    isDark
                      ? 'border-slate-800 bg-slate-950/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <Search className={`h-3.5 w-3.5 ${mutedText}`} />
                  <input
                    type="text"
                    value={playerQuery}
                    onChange={(e) => setPlayerQuery(e.target.value)}
                    placeholder="搜索球员姓名/位置/号码"
                    className={`w-full bg-transparent text-xs outline-none ${
                      isDark
                        ? 'text-slate-100 placeholder:text-slate-500'
                        : 'text-slate-800 placeholder:text-slate-400'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setInjuredOnly((v) => !v)}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] transition ${
                    injuredOnly
                      ? isDark
                        ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                        : 'border-amber-400 bg-amber-50 text-amber-700'
                      : isDark
                        ? 'border-slate-800 bg-slate-950/70 text-slate-400'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  仅看伤病
                </button>
              </div>

              <div className="max-h-[240px] space-y-1.5 overflow-y-auto pr-1">
                {filteredRoster.length === 0 ? (
                  <div className={`py-4 text-center text-xs ${mutedText}`}>
                    无匹配球员
                  </div>
                ) : (
                  filteredRoster.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlayer(p)}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        isDark
                          ? 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-800/60'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-7 text-center font-mono text-xs font-bold ${mutedText}`}>
                          #{p.jersey || '-'}
                        </span>
                        <div className="min-w-0">
                          <div className={`truncate text-xs font-medium ${primaryText}`}>
                            {p.fullName}
                          </div>
                          <div className={`text-[10px] ${mutedText}`}>
                            {p.position || '-'} {p.height ? `· ${p.height}` : ''}
                          </div>
                        </div>
                      </div>
                      {p.injuryStatus && (
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                            isDark
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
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
                <div className={`py-4 text-center text-xs ${mutedText}`}>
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
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                        isCurrent
                          ? isDark
                            ? 'border border-sky-500/50 bg-sky-500/15 text-sky-200'
                            : 'border border-blue-400/70 bg-blue-50 text-blue-800'
                          : isDark
                            ? 'bg-slate-950/50 text-slate-300'
                            : 'bg-white border border-slate-200/80 text-slate-700'
                      } ${
                        matched
                          ? isDark
                            ? 'cursor-pointer hover:bg-slate-800/80'
                            : 'cursor-pointer hover:bg-slate-100'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={`w-5 font-mono text-[11px] ${mutedText}`}>
                          {row.rank ?? idx + 1}
                        </span>
                        <span className="truncate font-medium">{row.teamName}</span>
                      </div>
                      <span className={`shrink-0 font-mono text-[11px] ${mutedText}`}>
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
        isDark={isDark}
        player={selectedPlayer}
        category={entity.category}
        entityId={entity.id}
        onClose={() => setSelectedPlayer(null)}
      />
    </div>
  );
};
