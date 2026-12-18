import { useCallback, useState } from 'react';

export interface UseLocalStorageOptions {
  /** 历史遗留存储键名，若新键不存在则自动读取并平滑迁移 */
  legacyKey?: string;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * 带安全降级、对象默认值合并与旧键平滑迁移的 localStorage 持久化 Hook
 * @param key 当前存储键名
 * @param initialValue 默认值（若为纯对象，读取时自动与持久化结果浅合并以兼容新增字段）
 * @param options 可选配置（如 legacyKey）
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: UseLocalStorageOptions
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      let raw = localStorage.getItem(key);
      if (raw === null && options?.legacyKey) {
        const legacyRaw = localStorage.getItem(options.legacyKey);
        if (legacyRaw !== null) {
          raw = legacyRaw;
          localStorage.setItem(key, legacyRaw);
          localStorage.removeItem(options.legacyKey);
        }
      }
      if (raw === null) return initialValue;

      const parsed = JSON.parse(raw) as T;
      if (isPlainObject(initialValue) && isPlainObject(parsed)) {
        return { ...initialValue, ...parsed } as T;
      }
      return parsed;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const next = value instanceof Function ? value(prev) : value;
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
        return next;
      });
    },
    [key]
  );

  return [storedValue, setValue];
}
