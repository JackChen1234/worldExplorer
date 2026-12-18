import type {
  LayerCategory,
  MapEntity,
  PlayerOverview,
  RosterPlayer,
  ScoreboardGame,
  StandingEntry,
  TeamScheduleGame,
} from '../types/map';
import { fetchJsonWithTimeout } from '../utils/http';

const LEAGUE_PATH_MAP: Partial<Record<LayerCategory, string>> = {
  nba: 'basketball/nba',
  wnba: 'basketball/wnba',
  nfl: 'football/nfl',
  mlb: 'baseball/mlb',
  nhl: 'hockey/nhl',
  football: 'soccer/eng.1',
};

export function resolveEspnLeaguePath(
  category: LayerCategory,
  entityId?: string
): string | null {
  if (entityId) {
    if (entityId.startsWith('fb-laliga-')) return 'soccer/esp.1';
    if (entityId.startsWith('fb-epl-')) return 'soccer/eng.1';
    if (entityId.startsWith('fb-bundes-') || entityId.startsWith('fb-bund-')) return 'soccer/ger.1';
    if (entityId.startsWith('fb-ligue1-')) return 'soccer/fra.1';
    if (entityId.startsWith('fb-seriea-')) return 'soccer/ita.1';
  }
  return LEAGUE_PATH_MAP[category] ?? null;
}

/** 部分球队的 ESPN 接口缩写与常规展示缩写不一致，需要显式映射避免 404 */
const ESPN_ABBR_OVERRIDES: Record<string, string> = {
  // NBA
  'nba-gsw': 'gs',
  'nba-nop': 'no',
  'nba-nyk': 'ny',
  'nba-sas': 'sa',
  'nba-uta': 'utah',
  'nba-was': 'wsh',
  // WNBA
  'wnba-nyl': 'ny',
  'wnba-lva': 'lv',
  'wnba-las': 'la',
  'wnba-con': 'conn',
  'wnba-gsv': 'gsv',
  'wnba-was': 'wsh',
  // NFL
  'nfl-was': 'wsh',
  // NHL
  'nhl-lak': 'la',
  'nhl-sjs': 'sj',
  'nhl-tbl': 'tb',
};

/** 解析球队在 ESPN API 中使用的团队缩写 */
export function resolveEspnTeamAbbr(entity: Pick<MapEntity, 'id' | 'shortName'>): string {
  return (ESPN_ABBR_OVERRIDES[entity.id] ?? entity.shortName).toLowerCase();
}

const MAX_ESPN_CACHE_SIZE = 120;
const espnCache = new Map<string, { data: unknown; expiresAt: number }>();
const espnInFlight = new Map<string, Promise<unknown>>();

/**
 * 带内存 TTL 缓存与并发请求去重的 ESPN JSON 拉取器
 * @param url ESPN 接口地址
 * @param ttlMs 缓存有效期（毫秒），默认 3 分钟
 * @param signal 可选外部取消信号
 * @param timeoutMs 单次请求超时（毫秒），默认 5500ms
 */
async function fetchEspnJson(
  url: string,
  ttlMs = 3 * 60 * 1000,
  signal?: AbortSignal,
  timeoutMs = 5500
): Promise<unknown> {
  const cached = espnCache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  // 未携带独立取消信号时复用进行中的同 URL 请求，避免重复打爆 ESPN 接口
  if (!signal) {
    const pending = espnInFlight.get(url);
    if (pending) return pending;
  }

  const req = fetchJsonWithTimeout(url, timeoutMs, signal).then((data) => {
    if (data !== null) {
      if (espnCache.size >= MAX_ESPN_CACHE_SIZE) {
        const oldest = espnCache.keys().next().value;
        if (oldest !== undefined) espnCache.delete(oldest);
      }
      espnCache.set(url, { data, expiresAt: Date.now() + ttlMs });
    }
    return data;
  });

  if (!signal) {
    espnInFlight.set(url, req);
    req.finally(() => {
      espnInFlight.delete(url);
    });
  }

  return req;
}

function matchEntityByAbbrOrName(
  abbr: string,
  name: string,
  category: LayerCategory,
  allEntities: MapEntity[]
): string | undefined {
  const normAbbr = abbr.toUpperCase();
  const normName = name.toLowerCase();
  const found = allEntities.find(
    (e) =>
      e.category === category &&
      (e.shortName.toUpperCase() === normAbbr ||
        resolveEspnTeamAbbr(e).toUpperCase() === normAbbr ||
        e.nameEn.toLowerCase().includes(normName) ||
        normName.includes(e.nameEn.toLowerCase()))
  );
  return found?.id;
}

/** 获取指定球队的赛季赛程（内置 3 分钟缓存） */
export async function fetchTeamSchedule(
  entity: MapEntity,
  allEntities: MapEntity[],
  signal?: AbortSignal
): Promise<TeamScheduleGame[]> {
  const path = resolveEspnLeaguePath(entity.category, entity.id);
  if (!path) return [];

  const abbr = resolveEspnTeamAbbr(entity);
  const url = `https://site.api.espn.com/apis/site/v2/sports/${path}/teams/${abbr}/schedule`;
  const data = (await fetchEspnJson(url, 3 * 60 * 1000, signal)) as {
    events?: Array<{
      id: string;
      date: string;
      competitions?: Array<{
        venue?: { fullName?: string };
        status?: { type?: { state?: string; shortDetail?: string } };
        competitors?: Array<{
          homeAway: 'home' | 'away';
          team?: { abbreviation?: string; displayName?: string; logos?: Array<{ href: string }> };
          score?: { displayValue?: string } | string;
        }>;
      }>;
    }>;
  } | null;

  if (!data?.events?.length) return [];

  return data.events.slice(0, 24).map((ev) => {
    const comp = ev.competitions?.[0];
    const competitors = comp?.competitors ?? [];
    const teamSide =
      competitors.find((c) => {
        const compAbbr = c.team?.abbreviation?.toLowerCase();
        return compAbbr === abbr || compAbbr === entity.shortName.toLowerCase();
      }) ?? competitors[0];
    const oppSide = competitors.find((c) => c !== teamSide) ?? competitors[1];

    const getScore = (s?: { displayValue?: string } | string) =>
      typeof s === 'string' ? s : s?.displayValue;

    const state = (comp?.status?.type?.state as 'pre' | 'in' | 'post') || 'pre';
    const oppAbbr = oppSide?.team?.abbreviation || 'OPP';
    const oppName = oppSide?.team?.displayName || 'Opponent';

    return {
      id: ev.id,
      date: ev.date,
      status: state,
      statusText: comp?.status?.type?.shortDetail || '',
      isHome: teamSide?.homeAway === 'home',
      opponentName: oppName,
      opponentAbbr: oppAbbr,
      opponentLogo: oppSide?.team?.logos?.[0]?.href,
      teamScore: getScore(teamSide?.score),
      opponentScore: getScore(oppSide?.score),
      venue: comp?.venue?.fullName,
      matchedEntityId: matchEntityByAbbrOrName(oppAbbr, oppName, entity.category, allEntities),
    };
  });
}

/** 获取球队大名单与联盟伤病状态（阵容与全联盟伤病分别缓存 5 分钟） */
export async function fetchTeamRoster(
  entity: MapEntity,
  signal?: AbortSignal
): Promise<RosterPlayer[]> {
  const path = resolveEspnLeaguePath(entity.category, entity.id);
  if (!path) return [];

  const abbr = resolveEspnTeamAbbr(entity);
  const [rosterRes, injuriesRes] = await Promise.all([
    fetchEspnJson(
      `https://site.api.espn.com/apis/site/v2/sports/${path}/teams/${abbr}/roster`,
      5 * 60 * 1000,
      signal
    ),
    fetchEspnJson(
      `https://site.api.espn.com/apis/site/v2/sports/${path}/injuries`,
      5 * 60 * 1000,
      signal
    ),
  ]);

  const injuryMap = new Map<string, { status?: string; detail?: string }>();
  const injData = injuriesRes as {
    injuries?: Array<{
      injuries?: Array<{
        athlete?: { id?: string };
        status?: string;
        shortComment?: string;
      }>;
    }>;
  } | null;

  injData?.injuries?.forEach((teamInj) => {
    teamInj.injuries?.forEach((item) => {
      if (item.athlete?.id) {
        injuryMap.set(item.athlete.id, {
          status: item.status,
          detail: item.shortComment,
        });
      }
    });
  });

  const rData = rosterRes as {
    athletes?: Array<{
      id?: string;
      fullName?: string;
      jersey?: string;
      position?: { abbreviation?: string };
      age?: number;
      displayHeight?: string;
      displayWeight?: string;
      contract?: { salary?: number };
      headshot?: { href?: string };
      items?: Array<{
        id: string;
        fullName: string;
        jersey?: string;
        position?: { abbreviation?: string };
        age?: number;
        displayHeight?: string;
        displayWeight?: string;
        contract?: { salary?: number };
        headshot?: { href?: string };
      }>;
    }>;
  } | null;

  if (!rData?.athletes?.length) return [];

  const players: RosterPlayer[] = [];
  for (const entry of rData.athletes) {
    const list = Array.isArray(entry.items) ? entry.items : [entry];
    for (const p of list) {
      if (!p.id || !p.fullName) continue;
      const inj = injuryMap.get(p.id);
      players.push({
        id: p.id,
        fullName: p.fullName,
        jersey: p.jersey,
        position: p.position?.abbreviation,
        age: p.age,
        height: p.displayHeight,
        weight: p.displayWeight,
        salary: p.contract?.salary,
        headshot: p.headshot?.href,
        injuryStatus: inj?.status,
        injuryDetail: inj?.detail,
      });
    }
  }
  return players;
}

/** 获取联赛分区积分榜（内置 5 分钟缓存） */
export async function fetchLeagueStandings(
  category: LayerCategory,
  allEntities: MapEntity[],
  entityId?: string,
  signal?: AbortSignal
): Promise<StandingEntry[]> {
  const path = resolveEspnLeaguePath(category, entityId);
  if (!path) return [];

  const url = `https://site.api.espn.com/apis/v2/sports/${path}/standings`;
  const data = (await fetchEspnJson(url, 5 * 60 * 1000, signal)) as {
    children?: Array<{
      name?: string;
      standings?: {
        entries?: Array<{
          team?: { abbreviation?: string; displayName?: string };
          stats?: Array<{ name?: string; value?: number; displayValue?: string }>;
        }>;
      };
    }>;
  } | null;

  if (!data?.children?.length) return [];

  const rows: StandingEntry[] = [];
  for (const group of data.children) {
    const entries = group.standings?.entries ?? [];
    entries.forEach((entry, idx) => {
      const statsMap = new Map<string, { value?: number; display?: string }>();
      entry.stats?.forEach((s) => {
        if (s.name) statsMap.set(s.name, { value: s.value, display: s.displayValue });
      });

      const abbr = entry.team?.abbreviation || '';
      const name = entry.team?.displayName || '';
      rows.push({
        teamName: name,
        teamAbbr: abbr,
        wins: Number(statsMap.get('wins')?.value ?? 0),
        losses: Number(statsMap.get('losses')?.value ?? 0),
        ties: statsMap.get('ties')?.value,
        winPct: statsMap.get('winPercent')?.display,
        points: statsMap.get('points')?.value,
        rank: idx + 1,
        groupName: group.name,
        matchedEntityId: matchEntityByAbbrOrName(abbr, name, category, allEntities),
      });
    });
  }

  return rows;
}

/** 获取联赛近期/实时赛程比分（内置 2 分钟缓存） */
export async function fetchLeagueScoreboard(
  category: LayerCategory,
  allEntities: MapEntity[],
  signal?: AbortSignal
): Promise<ScoreboardGame[]> {
  const path = resolveEspnLeaguePath(category);
  if (!path) return [];

  const url = `https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard`;
  const data = (await fetchEspnJson(url, 2 * 60 * 1000, signal)) as {
    events?: Array<{
      id: string;
      date: string;
      competitions?: Array<{
        status?: { type?: { state?: string; shortDetail?: string } };
        competitors?: Array<{
          homeAway: 'home' | 'away';
          team?: { abbreviation?: string; shortDisplayName?: string; displayName?: string };
          score?: string;
        }>;
      }>;
    }>;
  } | null;

  if (!data?.events?.length) return [];

  return data.events.slice(0, 16).map((ev) => {
    const comp = ev.competitions?.[0];
    const home = comp?.competitors?.find((c) => c.homeAway === 'home') ?? comp?.competitors?.[0];
    const away = comp?.competitors?.find((c) => c.homeAway === 'away') ?? comp?.competitors?.[1];

    const homeAbbr = home?.team?.abbreviation || '';
    const awayAbbr = away?.team?.abbreviation || '';
    const homeName = home?.team?.shortDisplayName || home?.team?.displayName || 'Home';
    const awayName = away?.team?.shortDisplayName || away?.team?.displayName || 'Away';

    return {
      id: ev.id,
      date: ev.date,
      status: (comp?.status?.type?.state as 'pre' | 'in' | 'post') || 'pre',
      statusText: comp?.status?.type?.shortDetail || '',
      homeTeam: homeName,
      homeAbbr,
      homeScore: home?.score || '0',
      awayTeam: awayName,
      awayAbbr,
      awayScore: away?.score || '0',
      homeEntityId: matchEntityByAbbrOrName(homeAbbr, homeName, category, allEntities),
      awayEntityId: matchEntityByAbbrOrName(awayAbbr, awayName, category, allEntities),
    };
  });
}

/** 获取单个球员的赛季技术统计概览（内置 5 分钟缓存） */
export async function fetchPlayerStats(
  category: LayerCategory,
  athleteId: string,
  entityId?: string,
  signal?: AbortSignal
): Promise<PlayerOverview | null> {
  const path = resolveEspnLeaguePath(category, entityId);
  if (!path) return null;

  const url = `https://site.web.api.espn.com/apis/common/v3/sports/${path}/athletes/${athleteId}/overview`;
  const data = (await fetchEspnJson(url, 5 * 60 * 1000, signal)) as {
    athlete?: {
      id?: string;
      fullName?: string;
      displayName?: string;
      jersey?: string;
      position?: { displayName?: string };
      team?: { displayName?: string };
      headshot?: { href?: string };
      contract?: { salary?: number };
    };
    statistics?: {
      labels?: string[];
      splits?: Array<{ displayName?: string; stats?: string[] }>;
    };
  } | null;

  if (!data?.athlete) return null;

  const labels = data.statistics?.labels ?? [];
  const latestSplit = data.statistics?.splits?.[0]?.stats ?? [];
  const statsSummary = labels.slice(0, 8).map((label, i) => ({
    label,
    value: latestSplit[i] ?? '-',
  }));

  return {
    id: data.athlete.id || athleteId,
    fullName: data.athlete.fullName || data.athlete.displayName || '球员',
    displayName: data.athlete.displayName,
    position: data.athlete.position?.displayName,
    jersey: data.athlete.jersey,
    teamName: data.athlete.team?.displayName,
    headshot: data.athlete.headshot?.href,
    salary: data.athlete.contract?.salary,
    statsSummary,
  };
}

export function formatSalaryUsd(salary?: number): string {
  if (!salary || salary <= 0) return '暂无公开薪资';
  if (salary >= 1_000_000) {
    return `$${(salary / 1_000_000).toFixed(2)}M / 年`;
  }
  return `$${salary.toLocaleString('en-US')} / 年`;
}
