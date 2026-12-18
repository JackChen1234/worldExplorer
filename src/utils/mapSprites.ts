export const SPRITE_DPR =
  typeof window !== 'undefined'
    ? Math.min(Math.max(window.devicePixelRatio || 2, 1.5), 3)
    : 2;

const CJK_FONT_FAMILY =
  '"Microsoft YaHei UI", "PingFang SC", "Hiragino Sans GB", "Segoe UI Variable", "Segoe UI", sans-serif';

export interface SpriteImageData {
  width: number;
  height: number;
  data: Uint8Array;
}

const MAX_SPRITE_CACHE_SIZE = 400;
const spriteCache = new Map<string, SpriteImageData>();
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;

function getMeasureContext(): CanvasRenderingContext2D {
  if (!sharedMeasureCtx) {
    sharedMeasureCtx = document.createElement('canvas').getContext('2d')!;
  }
  return sharedMeasureCtx;
}

function getCachedSprite(
  key: string,
  factory: () => SpriteImageData
): SpriteImageData {
  const hit = spriteCache.get(key);
  if (hit) {
    // 命中后移至末尾维持简易 LRU 顺序
    spriteCache.delete(key);
    spriteCache.set(key, hit);
    return hit;
  }
  const created = factory();
  if (spriteCache.size >= MAX_SPRITE_CACHE_SIZE) {
    const oldest = spriteCache.keys().next().value;
    if (oldest !== undefined) spriteCache.delete(oldest);
  }
  spriteCache.set(key, created);
  return created;
}

/**
 * 生成「国旗 + 主副标题」复合标签的 RGBA 像素数据
 * @param flagImg 已加载的国旗图片；未加载完成时回退绘制国家代码徽章
 * @param countryCode 国家二字代码（如 CN、US）
 * @param primaryText 主标签文字
 * @param secondaryText 可选副标签文字
 */
export function createFlagLabelImageData(
  flagImg: HTMLImageElement | null,
  countryCode: string,
  primaryText: string,
  secondaryText?: string
): SpriteImageData {
  const primaryFont = `600 10.5px ${CJK_FONT_FAMILY}`;
  const secondaryFont = `400 9.5px ${CJK_FONT_FAMILY}`;

  const mCtx = getMeasureContext();
  mCtx.font = primaryFont;
  const primaryW = Math.ceil(mCtx.measureText(primaryText).width);

  let secondaryW = 0;
  const secGap = secondaryText ? 4 : 0;
  if (secondaryText) {
    mCtx.font = secondaryFont;
    secondaryW = Math.ceil(mCtx.measureText(secondaryText).width);
  }

  const flagW = 14;
  const flagH = 10;
  const flagGap = 4;
  const padX = 3;
  const padY = 2;

  const logicalW = padX * 2 + flagW + flagGap + primaryW + secGap + secondaryW;
  const logicalH = 14 + padY * 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(logicalW * SPRITE_DPR);
  canvas.height = Math.round(logicalH * SPRITE_DPR);

  const ctx = canvas.getContext('2d')!;
  ctx.scale(SPRITE_DPR, SPRITE_DPR);

  const flagX = padX;
  const flagY = (logicalH - flagH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  if (flagImg && flagImg.complete && flagImg.naturalWidth > 0) {
    ctx.beginPath();
    ctx.roundRect(flagX, flagY, flagW, flagH, 1.5);
    ctx.clip();
    ctx.drawImage(flagImg, flagX, flagY, flagW, flagH);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(flagX, flagY, flagW, flagH, 1.5);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 6.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(countryCode.toUpperCase(), flagX + flagW / 2, flagY + flagH / 2 + 0.3);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.roundRect(flagX, flagY, flagW, flagH, 1.5);
  ctx.stroke();

  const textY = logicalH / 2 + 0.5;
  const primaryX = flagX + flagW + flagGap;

  ctx.font = primaryFont;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10, 15, 28, 0.92)';
  ctx.lineWidth = 2.8;
  ctx.strokeText(primaryText, primaryX, textY);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(primaryText, primaryX, textY);

  if (secondaryText) {
    const secX = primaryX + primaryW + secGap;
    ctx.font = secondaryFont;
    ctx.strokeStyle = 'rgba(10, 15, 28, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.strokeText(secondaryText, secX, textY + 0.2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(secondaryText, secX, textY + 0.2);
  }

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return {
    width: canvas.width,
    height: canvas.height,
    data: new Uint8Array(imgData.data.buffer),
  };
}

/**
 * 生成带深色描边的纯中文/文字标签 Sprite（内置 LRU 缓存，切底图时直接复用）
 * @param label 标签文字
 * @param textColor 文字颜色，默认 '#f8fafc'
 */
export function createTextLabelImageData(
  label: string,
  textColor = '#f8fafc'
): SpriteImageData {
  return getCachedSprite(`text:${textColor}:${label}`, () => {
    const font = `500 10.5px ${CJK_FONT_FAMILY}`;
    const mCtx = getMeasureContext();
    mCtx.font = font;
    const textWidth = Math.ceil(mCtx.measureText(label).width);

    const padX = 4;
    const padY = 2;
    const logicalW = textWidth + padX * 2;
    const logicalH = 14 + padY * 2;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * SPRITE_DPR);
    canvas.height = Math.round(logicalH * SPRITE_DPR);

    const ctx = canvas.getContext('2d')!;
    ctx.scale(SPRITE_DPR, SPRITE_DPR);

    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.lineWidth = 2.8;
    ctx.strokeText(label, logicalW / 2, logicalH / 2 + 0.5);

    ctx.fillStyle = textColor;
    ctx.fillText(label, logicalW / 2, logicalH / 2 + 0.5);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: new Uint8Array(imgData.data.buffer),
    };
  });
}

/**
 * 生成实体圆点内的简称徽章 Sprite
 * @param shortName 实体简称（如 LAL、MIT）
 */
export function createShortBadgeImageData(shortName: string): SpriteImageData {
  return getCachedSprite(`badge:${shortName}`, () => {
    const font = `700 8.5px ${CJK_FONT_FAMILY}`;
    const mCtx = getMeasureContext();
    mCtx.font = font;
    const textWidth = Math.ceil(mCtx.measureText(shortName).width);

    const logicalW = Math.max(20, textWidth + 6);
    const logicalH = 14;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * SPRITE_DPR);
    canvas.height = Math.round(logicalH * SPRITE_DPR);

    const ctx = canvas.getContext('2d')!;
    ctx.scale(SPRITE_DPR, SPRITE_DPR);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(shortName, logicalW / 2, logicalH / 2 + 0.5);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: new Uint8Array(imgData.data.buffer),
    };
  });
}

/**
 * 生成国际港口胶囊标签 Sprite
 * @param label 港口中文名称
 */
export function createPortLabelImageData(label: string): SpriteImageData {
  return getCachedSprite(`port:${label}`, () => {
    const font = `500 10px ${CJK_FONT_FAMILY}`;
    const text = `⚓ ${label}`;
    const mCtx = getMeasureContext();
    mCtx.font = font;
    const textWidth = Math.ceil(mCtx.measureText(text).width);

    const padX = 5;
    const padY = 2;
    const logicalW = textWidth + padX * 2;
    const logicalH = 13 + padY * 2;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * SPRITE_DPR);
    canvas.height = Math.round(logicalH * SPRITE_DPR);

    const ctx = canvas.getContext('2d')!;
    ctx.scale(SPRITE_DPR, SPRITE_DPR);

    ctx.fillStyle = 'rgba(8, 47, 73, 0.86)';
    ctx.beginPath();
    ctx.roundRect(0.5, 0.5, logicalW - 1, logicalH - 1, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(text, logicalW / 2, logicalH / 2 + 0.5);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: new Uint8Array(imgData.data.buffer),
    };
  });
}

/**
 * 生成省/州行政区中文标签 Sprite（按深浅底图分别缓存）
 * @param label 省/州名称
 * @param isDark 当前是否为深色底图
 */
export function createRegionLabelImageData(
  label: string,
  isDark = true
): SpriteImageData {
  return getCachedSprite(`reg:${isDark ? 'd' : 'l'}:${label}`, () => {
    const font = `600 10px ${CJK_FONT_FAMILY}`;
    const mCtx = getMeasureContext();
    mCtx.font = font;
    const textWidth = Math.ceil(mCtx.measureText(label).width);

    const padX = 4;
    const padY = 2;
    const logicalW = textWidth + padX * 2;
    const logicalH = 14 + padY * 2;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * SPRITE_DPR);
    canvas.height = Math.round(logicalH * SPRITE_DPR);

    const ctx = canvas.getContext('2d')!;
    ctx.scale(SPRITE_DPR, SPRITE_DPR);

    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2.6;
    ctx.strokeText(label, logicalW / 2, logicalH / 2 + 0.5);

    ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
    ctx.fillText(label, logicalW / 2, logicalH / 2 + 0.5);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: new Uint8Array(imgData.data.buffer),
    };
  });
}

/**
 * 生成聚合圆圈内的数字计数 Sprite（用于在无 glyphs 字体源的国内底图模式下显示聚合数）
 * @param countText 聚合数字文本（如 "12"、"1.2k"）
 */
export function createClusterCountImageData(countText: string): SpriteImageData {
  return getCachedSprite(`cluster:${countText}`, () => {
    const font = `700 12px ${CJK_FONT_FAMILY}`;
    const mCtx = getMeasureContext();
    mCtx.font = font;
    const textWidth = Math.ceil(mCtx.measureText(countText).width);

    const logicalW = Math.max(24, textWidth + 8);
    const logicalH = 18;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * SPRITE_DPR);
    canvas.height = Math.round(logicalH * SPRITE_DPR);

    const ctx = canvas.getContext('2d')!;
    ctx.scale(SPRITE_DPR, SPRITE_DPR);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(countText, logicalW / 2, logicalH / 2 + 0.5);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: new Uint8Array(imgData.data.buffer),
    };
  });
}
