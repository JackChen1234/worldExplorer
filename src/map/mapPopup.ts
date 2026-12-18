import type { MapNetworkMode, ReverseLookupResult, WeatherInfo } from '../types/map';
import { getStateLocalTime } from '../utils/timezone';

export interface ClickedMapPopupData {
  lat: number;
  lng: number;
  loading: boolean;
  info: ReverseLookupResult | null;
  weather: WeatherInfo | null;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildClickedPopupElement(params: {
  popupData: ClickedMapPopupData;
  isSaved: boolean;
  isDark: boolean;
  networkMode: MapNetworkMode;
  onClose: () => void;
  onSave: (info: ReverseLookupResult) => void;
}): HTMLDivElement {
  const { popupData, isSaved, isDark, networkMode, onClose, onSave } = params;
  const { lat, lng, loading, info, weather } = popupData;
  const localTime = getStateLocalTime(undefined, lng);
  const coordsText = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  const externalMapUrl =
    networkMode === 'cn'
      ? `https://uri.amap.com/marker?position=${lng},${lat}&name=${encodeURIComponent(
          info?.name || '选中位置'
        )}`
      : `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
  const externalBtnLabel = networkMode === 'cn' ? '高德地图' : '街景';
  const flagUrl = info?.countryCode
    ? networkMode === 'cn'
      ? `https://fastly.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/${info.countryCode.toLowerCase()}.svg`
      : `https://flagcdn.com/w40/${info.countryCode.toLowerCase()}.png`
    : '';

  const theme = isDark
    ? {
        bg: 'rgba(15, 23, 42, 0.94)',
        border: 'rgba(148, 163, 184, 0.22)',
        text: '#f1f5f9',
        title: '#ffffff',
        sub: '#cbd5e1',
        muted: '#94a3b8',
        btnBg: 'rgba(51, 65, 85, 0.65)',
        btnText: '#e2e8f0',
        btnBorder: 'rgba(148, 163, 184, 0.25)',
        saveActiveBg: 'rgba(245, 158, 11, 0.22)',
        saveActiveText: '#fbbf24',
        saveActiveBorder: 'rgba(245, 158, 11, 0.45)',
        linkBg: 'rgba(37, 99, 235, 0.2)',
        linkText: '#93c5fd',
        linkBorder: 'rgba(59, 130, 246, 0.35)',
        weatherBg: 'rgba(37, 99, 235, 0.16)',
        weatherBorder: 'rgba(59, 130, 246, 0.28)',
        weatherText: '#bfdbfe',
        badgeBg: 'rgba(30, 41, 59, 0.85)',
        badgeBorder: 'rgba(148, 163, 184, 0.22)',
        badgeText: '#e2e8f0',
        typeBg: 'rgba(16, 185, 129, 0.2)',
        typeBorder: 'rgba(16, 185, 129, 0.35)',
        typeText: '#6ee7b7',
        divider: 'rgba(148, 163, 184, 0.15)',
      }
    : {
        bg: 'rgba(255, 255, 255, 0.96)',
        border: 'rgba(148, 163, 184, 0.35)',
        text: '#1e293b',
        title: '#0f172a',
        sub: '#475569',
        muted: '#64748b',
        btnBg: '#f1f5f9',
        btnText: '#334155',
        btnBorder: '#cbd5e1',
        saveActiveBg: '#fef3c7',
        saveActiveText: '#b45309',
        saveActiveBorder: '#f59e0b',
        linkBg: '#eff6ff',
        linkText: '#1d4ed8',
        linkBorder: '#bfdbfe',
        weatherBg: '#eff6ff',
        weatherBorder: '#bfdbfe',
        weatherText: '#1e40af',
        badgeBg: '#f8fafc',
        badgeBorder: '#e2e8f0',
        badgeText: '#1e293b',
        typeBg: '#ecfdf5',
        typeBorder: '#a7f3d0',
        typeText: '#047857',
        divider: '#e2e8f0',
      };

  const wrapper = document.createElement('div');
  wrapper.style.width = '300px';
  wrapper.style.maxWidth = 'calc(100vw - 32px)';
  wrapper.style.background = theme.bg;
  wrapper.style.border = `1px solid ${theme.border}`;
  wrapper.style.borderRadius = '14px';
  wrapper.style.padding = '12px 14px';
  wrapper.style.color = theme.text;
  wrapper.style.backdropFilter = 'blur(12px)';
  wrapper.style.fontSize = '12px';
  wrapper.style.boxShadow = isDark
    ? '0 12px 32px rgba(2, 6, 23, 0.55)'
    : '0 12px 32px rgba(15, 23, 42, 0.16)';

  wrapper.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;">
      <div style="display:flex;align-items:center;gap:6px;">
        <button data-action="save" style="background:${
          isSaved ? theme.saveActiveBg : theme.btnBg
        };color:${isSaved ? theme.saveActiveText : theme.btnText};border:1px solid ${
    isSaved ? theme.saveActiveBorder : theme.btnBorder
  };border-radius:8px;padding:3px 8px;font-size:11px;cursor:pointer;">
          ${isSaved ? '★ 已收藏' : '☆ 收藏'}
        </button>
        <a href="${externalMapUrl}" target="_blank" rel="noreferrer" style="background:${theme.linkBg};color:${theme.linkText};border:1px solid ${theme.linkBorder};border-radius:8px;padding:3px 8px;font-size:11px;text-decoration:none;">
          ${externalBtnLabel}
        </a>
        <button data-action="copy" style="background:${theme.btnBg};color:${theme.btnText};border:1px solid ${theme.btnBorder};border-radius:8px;padding:3px 8px;font-size:11px;cursor:pointer;">
          复制
        </button>
      </div>
      <button data-action="close" style="background:transparent;color:${theme.muted};border:none;font-size:16px;line-height:1;cursor:pointer;padding:2px 4px;">×</button>
    </div>

    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:${theme.muted};margin-bottom:8px;">
      ${coordsText}
    </div>

    <div style="background:${theme.weatherBg};border:1px solid ${theme.weatherBorder};border-radius:9px;padding:6px 9px;font-size:11px;color:${theme.weatherText};margin-bottom:10px;">
      ${
        weather
          ? `${weather.emoji} ${weather.temperature}°C · ${escapeHtml(weather.labelZh)} · 湿度 ${
              weather.humidity ?? '--'
            }% · 风速 ${weather.windSpeed}km/h · ${escapeHtml(localTime.timeText)}`
          : `⏱ 当地时间 ${escapeHtml(localTime.timeText)} (${escapeHtml(localTime.labelZh)})`
      }
    </div>

    ${
      loading
        ? `<div style="color:${theme.muted};font-size:12px;">正在逆地理编码解析地点...</div>`
        : `
      ${
        info?.countryName || info?.countryCode
          ? `<div style="display:inline-flex;align-items:center;gap:6px;background:${theme.badgeBg};border:1px solid ${theme.badgeBorder};border-radius:6px;padding:2px 8px;margin-bottom:6px;font-size:11px;color:${theme.badgeText};">
              ${
                flagUrl
                  ? `<img src="${escapeHtml(flagUrl)}" alt="${escapeHtml(
                      info?.countryCode || ''
                    )}" style="width:16px;height:11px;border-radius:1.5px;object-fit:cover;box-shadow:0 0 0 0.5px rgba(15,23,42,0.2);" />`
                  : ''
              }
              <span style="font-weight:600;">${escapeHtml(
                info?.countryName || info?.countryCode || ''
              )}</span>
            </div>`
          : ''
      }
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <div style="font-weight:600;font-size:13px;color:${theme.title};">${escapeHtml(
          info?.name || '未知地点'
        )}</div>
        ${
          info?.placeType
            ? `<span style="flex-shrink:0;background:${theme.typeBg};color:${theme.typeText};border:1px solid ${theme.typeBorder};border-radius:9999px;padding:1px 7px;font-size:10px;">${escapeHtml(
                info.placeType
              )}</span>`
            : ''
        }
      </div>
      <div style="color:${theme.sub};font-size:11px;line-height:1.45;margin-bottom:6px;">
        ${escapeHtml(info?.address || info?.subtitle || '')}
      </div>
      ${
        info?.wikiSummary
          ? `<div class="custom-scrollbar" style="max-height:110px;overflow-y:auto;color:${theme.muted};font-size:11px;line-height:1.5;border-top:1px solid ${theme.divider};padding-top:6px;">${escapeHtml(
              info.wikiSummary
            )}</div>`
          : ''
      }
    `
    }
  `;

  wrapper.querySelector('[data-action="close"]')?.addEventListener('click', onClose);
  wrapper.querySelector('[data-action="copy"]')?.addEventListener('click', (ev) => {
    void navigator.clipboard?.writeText(coordsText);
    const btn = ev.currentTarget as HTMLButtonElement;
    btn.textContent = '已复制';
    setTimeout(() => {
      btn.textContent = '复制';
    }, 1500);
  });
  wrapper.querySelector('[data-action="save"]')?.addEventListener('click', () => {
    if (info && !isSaved) {
      onSave(info);
    }
  });

  return wrapper;
}
