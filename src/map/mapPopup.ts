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
  networkMode: MapNetworkMode;
  onClose: () => void;
  onSave: (info: ReverseLookupResult) => void;
}): HTMLDivElement {
  const { popupData, isSaved, networkMode, onClose, onSave } = params;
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

  const wrapper = document.createElement('div');
  wrapper.style.width = '300px';
  wrapper.style.maxWidth = 'calc(100vw - 32px)';
  wrapper.style.background = 'rgba(15, 23, 42, 0.94)';
  wrapper.style.border = '1px solid rgba(148, 163, 184, 0.22)';
  wrapper.style.borderRadius = '14px';
  wrapper.style.padding = '12px 14px';
  wrapper.style.color = '#f1f5f9';
  wrapper.style.backdropFilter = 'blur(12px)';
  wrapper.style.fontSize = '12px';

  wrapper.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;">
      <div style="display:flex;align-items:center;gap:6px;">
        <button data-action="save" style="background:${
          isSaved ? 'rgba(245,158,11,0.22)' : 'rgba(51,65,85,0.65)'
        };color:${isSaved ? '#fbbf24' : '#e2e8f0'};border:1px solid ${
    isSaved ? 'rgba(245,158,11,0.45)' : 'rgba(148,163,184,0.25)'
  };border-radius:8px;padding:3px 8px;font-size:11px;cursor:pointer;">
          ${isSaved ? '★ 已收藏' : '☆ 收藏'}
        </button>
        <a href="${externalMapUrl}" target="_blank" rel="noreferrer" style="background:rgba(37,99,235,0.2);color:#93c5fd;border:1px solid rgba(59,130,246,0.35);border-radius:8px;padding:3px 8px;font-size:11px;text-decoration:none;">
          ${externalBtnLabel}
        </a>
        <button data-action="copy" style="background:rgba(51,65,85,0.65);color:#cbd5e1;border:1px solid rgba(148,163,184,0.25);border-radius:8px;padding:3px 8px;font-size:11px;cursor:pointer;">
          复制
        </button>
      </div>
      <button data-action="close" style="background:transparent;color:#94a3b8;border:none;font-size:16px;line-height:1;cursor:pointer;padding:2px 4px;">×</button>
    </div>

    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#94a3b8;margin-bottom:8px;">
      ${coordsText}
    </div>

    <div style="background:rgba(37,99,235,0.16);border:1px solid rgba(59,130,246,0.28);border-radius:9px;padding:6px 9px;font-size:11px;color:#bfdbfe;margin-bottom:10px;">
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
        ? '<div style="color:#94a3b8;font-size:12px;">正在逆地理编码解析地点...</div>'
        : `
      ${
        info?.countryName || info?.countryCode
          ? `<div style="display:inline-flex;align-items:center;gap:6px;background:rgba(30,41,59,0.85);border:1px solid rgba(148,163,184,0.22);border-radius:6px;padding:2px 8px;margin-bottom:6px;font-size:11px;color:#e2e8f0;">
              ${
                flagUrl
                  ? `<img src="${escapeHtml(flagUrl)}" alt="${escapeHtml(
                      info?.countryCode || ''
                    )}" style="width:16px;height:11px;border-radius:1.5px;object-fit:cover;box-shadow:0 0 0 0.5px rgba(255,255,255,0.3);" />`
                  : ''
              }
              <span style="font-weight:600;">${escapeHtml(
                info?.countryName || info?.countryCode || ''
              )}</span>
            </div>`
          : ''
      }
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <div style="font-weight:600;font-size:13px;color:#ffffff;">${escapeHtml(
          info?.name || '未知地点'
        )}</div>
        ${
          info?.placeType
            ? `<span style="flex-shrink:0;background:rgba(16,185,129,0.2);color:#6ee7b7;border:1px solid rgba(16,185,129,0.35);border-radius:9999px;padding:1px 7px;font-size:10px;">${escapeHtml(
                info.placeType
              )}</span>`
            : ''
        }
      </div>
      <div style="color:#cbd5e1;font-size:11px;line-height:1.45;margin-bottom:6px;">
        ${escapeHtml(info?.address || info?.subtitle || '')}
      </div>
      ${
        info?.wikiSummary
          ? `<div class="custom-scrollbar" style="max-height:110px;overflow-y:auto;color:#94a3b8;font-size:11px;line-height:1.5;border-top:1px solid rgba(148,163,184,0.15);padding-top:6px;">${escapeHtml(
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
