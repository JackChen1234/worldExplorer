export interface StateTimezoneInfo {
  iana: string;
  labelZh: string;
}

export const STATE_TIMEZONE_MAP: Record<string, StateTimezoneInfo> = {
  AL: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  AK: { iana: 'America/Anchorage', labelZh: '阿拉斯加时间 AKT' },
  AZ: { iana: 'America/Phoenix', labelZh: '山地时间 MST' },
  AR: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  CA: { iana: 'America/Los_Angeles', labelZh: '太平洋时间 PT' },
  CO: { iana: 'America/Denver', labelZh: '山地时间 MT' },
  CT: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  DE: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  FL: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  GA: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  HI: { iana: 'Pacific/Honolulu', labelZh: '夏威夷时间 HST' },
  ID: { iana: 'America/Boise', labelZh: '山地时间 MT' },
  IL: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  IN: { iana: 'America/Indiana/Indianapolis', labelZh: '美东时间 ET' },
  IA: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  KS: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  KY: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  LA: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  ME: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  MD: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  MA: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  MI: { iana: 'America/Detroit', labelZh: '美东时间 ET' },
  MN: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  MS: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  MO: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  MT: { iana: 'America/Denver', labelZh: '山地时间 MT' },
  NE: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  NV: { iana: 'America/Los_Angeles', labelZh: '太平洋时间 PT' },
  NH: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  NJ: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  NM: { iana: 'America/Denver', labelZh: '山地时间 MT' },
  NY: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  NC: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  ND: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  OH: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  OK: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  OR: { iana: 'America/Los_Angeles', labelZh: '太平洋时间 PT' },
  PA: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  RI: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  SC: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  SD: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  TN: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  TX: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  UT: { iana: 'America/Denver', labelZh: '山地时间 MT' },
  VT: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  VA: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  WA: { iana: 'America/Los_Angeles', labelZh: '太平洋时间 PT' },
  WV: { iana: 'America/New_York', labelZh: '美东时间 ET' },
  WI: { iana: 'America/Chicago', labelZh: '美中时间 CT' },
  WY: { iana: 'America/Denver', labelZh: '山地时间 MT' },
  DC: { iana: 'America/New_York', labelZh: '美东时间 ET' },
};

const COUNTRY_OR_CITY_TZ: Record<string, StateTimezoneInfo> = {
  CN: { iana: 'Asia/Shanghai', labelZh: '北京时间 CST' },
  UK: { iana: 'Europe/London', labelZh: '伦敦时间 GMT/BST' },
  GB: { iana: 'Europe/London', labelZh: '伦敦时间 GMT/BST' },
  ES: { iana: 'Europe/Madrid', labelZh: '欧洲中部时间 CET' },
  DE: { iana: 'Europe/Berlin', labelZh: '欧洲中部时间 CET' },
  FR: { iana: 'Europe/Paris', labelZh: '欧洲中部时间 CET' },
  IT: { iana: 'Europe/Rome', labelZh: '欧洲中部时间 CET' },
  JP: { iana: 'Asia/Tokyo', labelZh: '东京时间 JST' },
  KR: { iana: 'Asia/Seoul', labelZh: '首尔时间 KST' },
  SG: { iana: 'Asia/Singapore', labelZh: '新加坡时间 SGT' },
  CH: { iana: 'Europe/Zurich', labelZh: '欧洲中部时间 CET' },
  CA_ON: { iana: 'America/Toronto', labelZh: '加东时间 ET' },
  ON: { iana: 'America/Toronto', labelZh: '加东时间 ET' },
  AU: { iana: 'Australia/Sydney', labelZh: '悉尼时间 AEST' },
  NL: { iana: 'Europe/Amsterdam', labelZh: '欧洲中部时间 CET' },
  SE: { iana: 'Europe/Stockholm', labelZh: '欧洲中部时间 CET' },
  HK: { iana: 'Asia/Hong_Kong', labelZh: '香港时间 HKT' },
  TW: { iana: 'Asia/Taipei', labelZh: '台北时间 CST' },
};

function resolveTimezoneInfo(stateCode?: string): StateTimezoneInfo | undefined {
  const code = (stateCode || '').toUpperCase();
  return STATE_TIMEZONE_MAP[code] || COUNTRY_OR_CITY_TZ[code];
}

/**
 * 获取指定州/国家或经度对应的当地时间文本与时区中文标签
 * @param stateCode 美国州二字码或国家/地区码（如 CA、CN、JP）
 * @param lng 经度（单位：度），当无法匹配 IANA 时区时按 15°/小时估算 UTC 偏移
 */
export function getStateLocalTime(
  stateCode?: string,
  lng?: number
): { timeText: string; labelZh: string } {
  const tzInfo = resolveTimezoneInfo(stateCode);

  if (tzInfo) {
    try {
      const formatted = new Intl.DateTimeFormat('zh-CN', {
        timeZone: tzInfo.iana,
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date());
      return { timeText: formatted, labelZh: tzInfo.labelZh };
    } catch {
      // fallback below
    }
  }

  // 根据经度估算 UTC 偏移
  const offsetHours = typeof lng === 'number' ? Math.round(lng / 15) : 0;
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const local = new Date(utcMs + offsetHours * 3600000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeText = `${pad(local.getMonth() + 1)}/${pad(local.getDate())} ${pad(local.getHours())}:${pad(local.getMinutes())}`;
  const sign = offsetHours >= 0 ? `+${offsetHours}` : `${offsetHours}`;
  return { timeText, labelZh: `UTC${sign}` };
}

/**
 * 计算目标地点相对 UTC 的时区偏移量（单位：分钟）
 * @param stateCode 美国州二字码或国家/地区码
 * @param lng 经度（单位：度），兜底估算用
 */
export function getTimezoneOffsetMinutes(
  stateCode?: string,
  lng?: number
): number {
  const tzInfo = resolveTimezoneInfo(stateCode);
  if (tzInfo) {
    try {
      const now = new Date();
      const utcDate = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(now.toLocaleString('en-US', { timeZone: tzInfo.iana }));
      return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
    } catch {
      // fallback below
    }
  }
  const offsetHours = typeof lng === 'number' ? Math.round(lng / 15) : 0;
  return offsetHours * 60;
}

/**
 * 计算两地之间的时差描述文案（单位：小时，保留 1 位小数）
 * @param fromStateCode 起点州/国家代码
 * @param fromLng 起点经度（度）
 * @param toStateCode 终点州/国家代码
 * @param toLng 终点经度（度）
 */
export function getTimezoneDiffText(
  fromStateCode?: string,
  fromLng?: number,
  toStateCode?: string,
  toLng?: number
): string {
  const fromMin = getTimezoneOffsetMinutes(fromStateCode, fromLng);
  const toMin = getTimezoneOffsetMinutes(toStateCode, toLng);
  const diffHours = Math.round(((toMin - fromMin) / 60) * 10) / 10;
  if (diffHours === 0) return '无时差';
  if (diffHours > 0) return `对方快 +${diffHours}h`;
  return `对方慢 ${diffHours}h`;
}
