import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastBannerProps {
  isDark: boolean;
  toast: ToastMessage | null;
}

/**
 * 全局轻量提示浮条（用于定位结果、剪贴板复制、导入/保存反馈）
 */
export const ToastBanner: React.FC<ToastBannerProps> = ({ isDark, toast }) => {
  if (!toast) return null;

  const icon =
    toast.type === 'success' ? (
      <CheckCircle2
        className={`h-4 w-4 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}
      />
    ) : toast.type === 'error' ? (
      <AlertCircle
        className={`h-4 w-4 shrink-0 ${isDark ? 'text-rose-400' : 'text-rose-600'}`}
      />
    ) : (
      <Info
        className={`h-4 w-4 shrink-0 ${isDark ? 'text-sky-400' : 'text-blue-600'}`}
      />
    );

  const surfaceClass = isDark
    ? 'border-slate-700/90 bg-slate-900/95 text-slate-100'
    : 'border-slate-200/90 bg-white/96 text-slate-800';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed left-1/2 top-4 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-xl ${surfaceClass}`}
    >
      {icon}
      <span className="truncate">{toast.text}</span>
    </div>
  );
};
