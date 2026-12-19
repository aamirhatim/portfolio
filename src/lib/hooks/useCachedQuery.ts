import { useEffect, useState } from "react";

const DEFAULT_TIMEOUT_MS = 4500;
const queryCache = new Map<string, unknown>();
const inFlightQueries = new Map<string, Promise<unknown>>();
const cacheVersions = new Map<string, number>();

function bumpCacheVersion(cacheKey: string): void {
  cacheVersions.set(cacheKey, (cacheVersions.get(cacheKey) ?? 0) + 1);
}

function runOrReuseQuery<T>(cacheKey: string, fetcher: () => Promise<T>): Promise<T> {
  const existing = inFlightQueries.get(cacheKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const versionAtStart = cacheVersions.get(cacheKey) ?? 0;
  const promise = fetcher()
    .then((result) => {
      // Only commit to cache if the key wasn't invalidated while the request was in flight
      if ((cacheVersions.get(cacheKey) ?? 0) === versionAtStart) {
        queryCache.set(cacheKey, result);
      }
      return result;
    })
    .finally(() => {
      inFlightQueries.delete(cacheKey);
    });

  inFlightQueries.set(cacheKey, promise);
  return promise;
}

/**
 * Warms the in-memory query cache without triggering React state updates.
 * Deduplicates concurrent requests against active `useCachedQuery` calls.
 */
export function prefetchQuery<T>(cacheKey: string, fetcher: () => Promise<T>): void {
  if (queryCache.has(cacheKey) || inFlightQueries.has(cacheKey)) return;
  runOrReuseQuery(cacheKey, fetcher).catch((err) => {
    console.error(`Failed to prefetch query '${cacheKey}':`, err);
  });
}

/**
 * Removes a single entry from the in-memory query cache.
 */
export function invalidateQuery(cacheKey: string): void {
  queryCache.delete(cacheKey);
  bumpCacheVersion(cacheKey);
}

/**
 * Removes all cached entries whose key starts with the given prefix.
 */
export function invalidateQueriesByPrefix(prefix: string): void {
  for (const key of queryCache.keys()) {
    if (key.startsWith(prefix)) {
      queryCache.delete(key);
      bumpCacheVersion(key);
    }
  }
}

export interface UseCachedQueryOptions<T> {
  initialData?: T;
  timeoutMs?: number;
}

interface QueryState<T> {
  key: string;
  version: number;
  status: "resolved" | "error" | "timeout";
  value?: T;
  error?: unknown;
}

/**
 * Fetches async data once per cache key with an in-memory cache, in-flight deduplication,
 * non-caching error handling, and late-resolution recovery after safety timeout.
 * Callers must wrap `fetcher` in `useCallback`.
 */
export function useCachedQuery<T>(
  cacheKey: string | null,
  fetcher: () => Promise<T>,
  options?: UseCachedQueryOptions<T>
): { data: T | undefined; isLoading: boolean; error: unknown | null } {
  const initialData = options?.initialData;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const currentVersion = cacheKey ? (cacheVersions.get(cacheKey) ?? 0) : 0;

  const [state, setState] = useState<QueryState<T> | null>(null);

  useEffect(() => {
    if (!cacheKey) return;

    // Never overwrite a fresher cached entry with initialData
    if (initialData !== undefined) {
      if (!queryCache.has(cacheKey)) {
        queryCache.set(cacheKey, initialData);
      }
      return;
    }

    if (queryCache.has(cacheKey)) return;

    let active = true;
    let settled = false;
    const versionAtStart = cacheVersions.get(cacheKey) ?? 0;

    const timeoutId = window.setTimeout(() => {
      if (!active || settled) return;
      setState({ key: cacheKey, version: versionAtStart, status: "timeout" });
    }, timeoutMs);

    runOrReuseQuery(cacheKey, fetcher)
      .then((result) => {
        settled = true;
        if (!active) return;
        setState({ key: cacheKey, version: versionAtStart, status: "resolved", value: result });
      })
      .catch((err) => {
        settled = true;
        console.error(`Failed to load query '${cacheKey}':`, err);
        if (active) {
          setState({ key: cacheKey, version: versionAtStart, status: "error", error: err });
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [cacheKey, fetcher, initialData, timeoutMs]);

  if (!cacheKey) {
    return { data: undefined, isLoading: false, error: null };
  }

  if (queryCache.has(cacheKey)) {
    return { data: queryCache.get(cacheKey) as T, isLoading: false, error: null };
  }

  if (initialData !== undefined) {
    return { data: initialData, isLoading: false, error: null };
  }

  if (state?.key === cacheKey && state.version === currentVersion) {
    if (state.status === "resolved") {
      return { data: state.value, isLoading: false, error: null };
    }
    if (state.status === "error") {
      return { data: undefined, isLoading: false, error: state.error ?? new Error("Load failed") };
    }
    if (state.status === "timeout") {
      return { data: undefined, isLoading: false, error: new Error("Request timed out") };
    }
  }

  return { data: undefined, isLoading: true, error: null };
}
