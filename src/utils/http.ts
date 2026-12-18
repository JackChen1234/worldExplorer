/**
 * 带超时控制与外部取消信号的 fetch 封装
 * @param url 请求地址
 * @param timeoutMs 超时时间（毫秒），默认 4500ms
 * @param externalSignal 可选外部取消信号（用于组件卸载或新请求覆盖时中止）
 */
export async function fetchWithTimeout(
  url: string,
  timeoutMs = 4500,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

/**
 * 带超时与异常兜底的 JSON 请求封装，失败或取消时返回 null
 * @param url 请求地址
 * @param timeoutMs 超时时间（毫秒），默认 4500ms
 * @param externalSignal 可选外部取消信号
 */
export async function fetchJsonWithTimeout<T = unknown>(
  url: string,
  timeoutMs = 4500,
  externalSignal?: AbortSignal
): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(url, timeoutMs, externalSignal);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
