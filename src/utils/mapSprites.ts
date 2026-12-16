export const SPRITE_DPR = 3;

const CJK_FONT_FAMILY =
  '"Microsoft YaHei UI", "PingFang SC", "Hiragino Sans GB", "Segoe UI Variable", "Segoe UI", sans-serif';

export function createFlagLabelImageData(
  flagImg: HTMLImageElement | null,
  countryCode: string,
  primaryText: string,
  secondaryText?: string
): { width: number; height: number; data: Uint8Array } {
  const primaryFont = `600 10.5px ${CJK_FONT_FAMILY}`;
  const secondaryFont = `400 9.5px ${CJK_FONT_FAMILY}`;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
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
  canvas.width = logicalW * SPRITE_DPR;
  canvas.height = logicalH * SPRITE_DPR;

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

export function createTextLabelImageData(
  label: string,
  textColor = '#f8fafc'
): { width: number; height: number; data: Uint8Array } {
  const font = `500 10.5px ${CJK_FONT_FAMILY}`;
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = font;
  const textWidth = Math.ceil(mCtx.measureText(label).width);

  const padX = 4;
  const padY = 2;
  const logicalW = textWidth + padX * 2;
  const logicalH = 14 + padY * 2;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * SPRITE_DPR;
  canvas.height = logicalH * SPRITE_DPR;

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
}

export function createShortBadgeImageData(
  shortName: string
): { width: number; height: number; data: Uint8Array } {
  const font = `700 8.5px ${CJK_FONT_FAMILY}`;
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = font;
  const textWidth = Math.ceil(mCtx.measureText(shortName).width);

  const logicalW = Math.max(20, textWidth + 6);
  const logicalH = 14;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * SPRITE_DPR;
  canvas.height = logicalH * SPRITE_DPR;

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
}

export function createPortLabelImageData(
  label: string
): { width: number; height: number; data: Uint8Array } {
  const font = `500 10px ${CJK_FONT_FAMILY}`;
  const text = `⚓ ${label}`;
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = font;
  const textWidth = Math.ceil(mCtx.measureText(text).width);

  const padX = 5;
  const padY = 2;
  const logicalW = textWidth + padX * 2;
  const logicalH = 13 + padY * 2;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * SPRITE_DPR;
  canvas.height = logicalH * SPRITE_DPR;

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
}

export function createRegionLabelImageData(
  label: string,
  isDark = true
): { width: number; height: number; data: Uint8Array } {
  const font = `600 10px ${CJK_FONT_FAMILY}`;
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = font;
  const textWidth = Math.ceil(mCtx.measureText(label).width);

  const padX = 4;
  const padY = 2;
  const logicalW = textWidth + padX * 2;
  const logicalH = 14 + padY * 2;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * SPRITE_DPR;
  canvas.height = logicalH * SPRITE_DPR;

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
}
