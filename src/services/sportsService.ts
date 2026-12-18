import type {
  LayerCategory,
  MapEntity,
  PlayerContractYear,
  PlayerInjuryDetail,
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

/** 将 ESPN 伤病状态英文文案映射为简洁中文标签 */
export function translateInjuryStatus(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (!s) return '休战';
  if (s === 'out' || s.includes('out')) return '缺阵 (Out)';
  if (s.includes('day-to-day') || s.includes('dtd')) return '每日观察 (DTD)';
  if (s.includes('questionable')) return '出战成疑 (Q)';
  if (s.includes('doubtful')) return '大概率缺阵 (D)';
  if (s.includes('probable')) return '大概率出战 (P)';
  if (s.includes('injured reserve') || s === 'ir') return '伤病名单 (IR)';
  if (s.includes('suspend')) return '禁赛 (Susp)';
  if (s.includes('rest')) return '轮休 (Rest)';
  return raw;
}

function formatShortDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function buildRecentDateRangeParam(daysBack = 3, daysAhead = 3): string {
  const fmt = (offsetDays: number) => {
    const d = new Date(Date.now() + offsetDays * 86_400_000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  };
  return `${fmt(-daysBack)}-${fmt(daysAhead)}`;
}

interface RawEspnAthlete {
  id?: string;
  fullName?: string;
  displayName?: string;
  jersey?: string;
  position?: { abbreviation?: string };
  age?: number;
  experience?: { years?: number };
  displayHeight?: string;
  displayWeight?: string;
  college?: { name?: string };
  birthPlace?: { city?: string; state?: string; country?: string };
  contract?: { salary?: number };
  contracts?: Array<{ salary?: number; season?: { year?: number } }>;
  headshot?: { href?: string };
  injuries?: Array<{ status?: string; longComment?: string; shortComment?: string }>;
  items?: RawEspnAthlete[];
}

/** 获取球队大名单、多年合同与结构化伤病详情（按公开年薪降序排列，内置 5 分钟缓存） */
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

  const injuryById = new Map<string, PlayerInjuryDetail>();
  const injuryByName = new Map<string, PlayerInjuryDetail>();
  const injData = injuriesRes as {
    injuries?: Array<{
      injuries?: Array<{
        athlete?: { id?: string; displayName?: string };
        status?: string;
        shortComment?: string;
        longComment?: string;
        date?: string;
        details?: {
          type?: string;
          location?: string;
          detail?: string;
          side?: string;
          returnDate?: string;
        };
      }>;
    }>;
  } | null;

  injData?.injuries?.forEach((teamInj) => {
    teamInj.injuries?.forEach((item) => {
      const status = item.status?.trim();
      if (!status) return;
      const d = item.details;
      const part = [d?.side, d?.type || d?.location].filter(Boolean).join(' ') || undefined;
      const info: PlayerInjuryDetail = {
        status,
        statusZh: translateInjuryStatus(status),
        part,
        detail: d?.detail || undefined,
        returnDate: d?.returnDate || undefined,
        shortComment: item.shortComment || undefined,
        longComment: item.longComment || undefined,
        updatedAt: formatShortDate(item.date),
      };
      if (item.athlete?.id) {
        injuryById.set(item.athlete.id, info);
      }
      if (item.athlete?.displayName) {
        injuryByName.set(item.athlete.displayName.toLowerCase(), info);
      }
    });
  });

  const rData = rosterRes as { athletes?: RawEspnAthlete[] } | null;
  if (!rData?.athletes?.length) return [];

  const currentYear = new Date().getFullYear();
  const players: RosterPlayer[] = [];

  for (const entry of rData.athletes) {
    const list = Array.isArray(entry.items) ? entry.items : [entry];
    for (const p of list) {
      const fullName = p.fullName || p.displayName;
      if (!p.id || !fullName) continue;

      const contracts: PlayerContractYear[] = Array.isArray(p.contracts)
        ? p.contracts
            .filter((c): c is { salary: number; season?: { year?: number } } =>
              typeof c.salary === 'number' && c.salary > 0
            )
            .map((c) => ({
              year: c.season?.year ?? currentYear,
              salary: c.salary,
            }))
            .sort((a, b) => a.year - b.year)
        : [];

      const activeContract =
        contracts.find((c) => c.year === currentYear || c.year === currentYear + 1) ?? contracts[0];
      const salary = p.contract?.salary ?? activeContract?.salary;

      const leagueInj = injuryById.get(p.id) ?? injuryByName.get(fullName.toLowerCase());
      const inlineInj = p.injuries?.[0];
      const injuryInfo: PlayerInjuryDetail | undefined =
        leagueInj ??
        (inlineInj?.status
          ? {
              status: inlineInj.status,
              statusZh: translateInjuryStatus(inlineInj.status),
              shortComment: inlineInj.shortComment,
              longComment: inlineInj.longComment,
            }
          : undefined);

      const birthPlace = p.birthPlace
        ? [p.birthPlace.city, p.birthPlace.state || p.birthPlace.country]
            .filter(Boolean)
            .join(', ')
        : undefined;

      players.push({
        id: p.id,
        fullName,
        jersey: p.jersey,
        position: p.position?.abbreviation,
        age: p.age,
        experience: p.experience?.years,
        height: p.displayHeight,
        weight: p.displayWeight,
        college: p.college?.name,
        birthPlace: birthPlace || undefined,
        salary,
        contracts: contracts.length > 0 ? contracts : undefined,
        headshot: p.headshot?.href,
        injuryStatus: injuryInfo?.status,
        injuryDetail: injuryInfo?.longComment ?? injuryInfo?.shortComment,
        injuryInfo,
      });
    }
  }

  // 按公开年薪降序排列，无薪资信息时按球衣号码升序
  players.sort((a, b) => {
    const salDiff = (b.salary ?? 0) - (a.salary ?? 0);
    if (salDiff !== 0) return salDiff;
    return Number(a.jersey || 999) - Number(b.jersey || 999);
  });

  return players;
}

/** 获取联赛分区积分榜（支持单表/多分区与季后赛种子解析，内置 5 分钟缓存） */
export async function fetchLeagueStandings(
  category: LayerCategory,
  allEntities: MapEntity[],
  entityId?: string,
  signal?: AbortSignal
): Promise<StandingEntry[]> {
  const path = resolveEspnLeaguePath(category, entityId);
  if (!path) return [];

  const url = `https://site.api.espn.com/apis/v2/sports/${path}/standings`;
  type StandingsGroupRaw = {
    name?: string;
    standings?: {
      entries?: Array<{
        team?: { abbreviation?: string; displayName?: string };
        stats?: Array<{ name?: string; value?: number; displayValue?: string }>;
      }>;
    };
  };
  const data = (await fetchEspnJson(url, 5 * 60 * 1000, signal)) as {
    children?: StandingsGroupRaw[];
    standings?: StandingsGroupRaw['standings'];
  } | null;

  const groups: StandingsGroupRaw[] = data?.children?.length
    ? data.children
    : data?.standings
      ? [{ name: '联盟总排名', standings: data.standings }]
      : [];

  if (!groups.length) return [];

  const rows: StandingEntry[] = [];
  for (const group of groups) {
    const entries = group.standings?.entries ?? [];
    entries.forEach((entry, idx) => {
      const statsMap = new Map<string, { value?: number; display?: string }>();
      entry.stats?.forEach((s) => {
        if (s.name) statsMap.set(s.name, { value: s.value, display: s.displayValue });
      });

      const abbr = entry.team?.abbreviation || '';
      const name = entry.team?.displayName || '';
      const seedRaw = statsMap.get('playoffSeed')?.value;
      rows.push({
        teamName: name,
        teamAbbr: abbr,
        wins: Number(statsMap.get('wins')?.value ?? 0),
        losses: Number(statsMap.get('losses')?.value ?? 0),
        ties: statsMap.get('ties')?.value,
        winPct: statsMap.get('winPercent')?.display,
        points: statsMap.get('points')?.value,
        rank: idx + 1,
        playoffSeed: typeof seedRaw === 'number' && seedRaw > 0 ? Math.round(seedRaw) : undefined,
        groupName: group.name,
        matchedEntityId: matchEntityByAbbrOrName(abbr, name, category, allEntities),
      });
    });
  }

  return rows;
}

/** 获取联赛近期/实时赛程比分（默认接口为空时自动回退至近 7 天日期区间，内置 2 分钟缓存） */
export async function fetchLeagueScoreboard(
  category: LayerCategory,
  allEntities: MapEntity[],
  signal?: AbortSignal
): Promise<ScoreboardGame[]> {
  const path = resolveEspnLeaguePath(category);
  if (!path) return [];

  type ScoreboardResponse = {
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
  };

  const baseUrl = `https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard`;
  let data = (await fetchEspnJson(baseUrl, 2 * 60 * 1000, signal)) as ScoreboardResponse | null;

  // 休赛日或国际足球周中无当日赛程时，回退拉取近 7 天赛程窗口
  if (!data?.events?.length) {
    const range = buildRecentDateRangeParam(3, 3);
    data = (await fetchEspnJson(
      `${baseUrl}?dates=${range}`,
      2 * 60 * 1000,
      signal
    )) as ScoreboardResponse | null;
  }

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
