import { useEffect, useState } from "react";

const DEFAULT_TIMEOUT_MS = 4500;
const queryCache = new Map<string, unknown>();
const inFlightQueries = new Map<string, Promise<unknown>>();

function runOrReuseQuery<T>(cacheKey: string, fetcher: () => Promise<T>): Promise<T> {
  const existing = inFlightQueries.get(cacheKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fetcher()
    .then((result) => {
      queryCache.set(cacheKey, result);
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
}

/**
 * Removes all cached entries whose key starts with the given prefix.
 */
export function invalidateQueriesByPrefix(prefix: string): void {
  for (const key of queryCache.keys()) {
    if (key.startsWith(prefix)) {
      queryCache.delete(key);
    }
  }
}

export interface UseCachedQueryOptions<T> {
  initialData?: T;
  timeoutMs?: number;
}

/**
 * Fetches async data once per cache key with an in-memory cache, in-flight deduplication,
 * and safety timeout, returning cached or initial data synchronously on re-entry to avoid
 * transition skeleton flashes. Callers must wrap `fetcher` in `useCallback`.
 */
export function useCachedQuery<T>(
  cacheKey: string | null,
  fetcher: () => Promise<T>,
  options?: UseCachedQueryOptions<T>
): { data: T | undefined; isLoading: boolean } {
  const initialData = options?.initialData;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const [fetched, setFetched] = useState<{ key: string; value: T } | null>(null);

  useEffect(() => {
    if (!cacheKey) return;

    if (initialData !== undefined) {
      queryCache.set(cacheKey, initialData);
      return;
    }

    if (queryCache.has(cacheKey)) return;

    let active = true;
    let timeoutId: number | undefined;

    const timeoutPromise = new Promise<"__timeout__">((resolve) => {
      timeoutId = window.setTimeout(() => resolve("__timeout__"), timeoutMs);
    });

    Promise.race([runOrReuseQuery(cacheKey, fetcher), timeoutPromise])
      .then((result) => {
        if (!active) return;
        if (result !== "__timeout__") {
          setFetched({ key: cacheKey, value: result });
        } else {
          setFetched({ key: cacheKey, value: undefined as T });
        }
      })
      .catch((err) => {
        console.error(`Failed to load query '${cacheKey}':`, err);
        if (active) {
          setFetched({ key: cacheKey, value: undefined as T });
        }
      })
      .finally(() => {
        if (timeoutId !== undefined) {
          window.clearTimeout(timeoutId);
        }
      });

    return () => {
      active = false;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [cacheKey, fetcher, initialData, timeoutMs]);

  if (initialData !== undefined) {
    return { data: initialData, isLoading: false };
  }

  if (!cacheKey) {
    return { data: undefined, isLoading: false };
  }

  if (fetched?.key === cacheKey) {
    return { data: fetched.value, isLoading: false };
  }

  if (queryCache.has(cacheKey)) {
    return { data: queryCache.get(cacheKey) as T, isLoading: false };
  }

  return { data: undefined, isLoading: true };
}
