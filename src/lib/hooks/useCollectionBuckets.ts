import { useCallback, useMemo, useState } from "react";
import { FirestoreDocType } from "../../data/datatypes";
import { CategoryOption } from "../../components/molecules/collection-manager/CategoryMenuButton";

export interface CollectionCategoriesConfig {
  /** Ordered category tabs (no "All" tab). First item is active by default. */
  items: CategoryOption[];
  /** Accessible name for the category tablist. */
  ariaLabel: string;
  /** Maps a document's data to one of the configured category IDs. */
  getCategory: (data: Record<string, unknown>) => string;
  /** Returns Firestore fields to update when moving a document to `categoryId`. */
  getCategoryPatch: (categoryId: string) => Record<string, unknown>;
  /** Optional per-category item caps preventing new additions or moves once reached. */
  maxItems?: Partial<Record<string, number>>;
}

const ALL_BUCKET_KEY = "__all__";

/**
 * Groups collection documents into mutually exclusive buckets (or a single `"__all__"` bucket),
 * tracks staged per-bucket reorder arrays, and exposes helpers to prune deleted/moved IDs
 * so stale reorder entries never resurrect later.
 */
export function useCollectionBuckets(
  sortedDocuments: FirestoreDocType[],
  categories?: CollectionCategoriesConfig
) {
  const [activeCategory, setActiveCategory] = useState<string>(
    () => categories?.items[0]?.id ?? ALL_BUCKET_KEY
  );
  const [pendingOrderByBucket, setPendingOrderByBucket] = useState<Record<string, string[]>>({});

  const bucketKeys = useMemo(
    () => (categories ? categories.items.map((item) => item.id) : [ALL_BUCKET_KEY]),
    [categories]
  );

  const activeBucketKey = useMemo(() => {
    if (!categories) return ALL_BUCKET_KEY;
    return bucketKeys.includes(activeCategory) ? activeCategory : bucketKeys[0];
  }, [activeCategory, bucketKeys, categories]);

  const baselineBuckets = useMemo(() => {
    const map: Record<string, FirestoreDocType[]> = {};
    for (const key of bucketKeys) {
      map[key] = [];
    }
    if (!categories) {
      map[ALL_BUCKET_KEY] = sortedDocuments;
      return map;
    }
    const fallbackKey = bucketKeys[0];
    for (const doc of sortedDocuments) {
      const cat = categories.getCategory(doc.data);
      const targetKey = Object.hasOwn(map, cat) ? cat : fallbackKey;
      map[targetKey].push(doc);
    }
    return map;
  }, [bucketKeys, categories, sortedDocuments]);

  const resolvedBuckets = useMemo(() => {
    const map: Record<string, FirestoreDocType[]> = {};
    for (const key of bucketKeys) {
      const baseline = baselineBuckets[key] ?? [];
      const pendingIds = pendingOrderByBucket[key];
      if (!pendingIds) {
        map[key] = baseline;
        continue;
      }
      const byId = new Map(baseline.map((doc) => [doc.id, doc]));
      const staged: FirestoreDocType[] = [];
      for (const id of pendingIds) {
        const doc = byId.get(id);
        if (doc) {
          staged.push(doc);
          byId.delete(id);
        }
      }
      for (const doc of byId.values()) {
        staged.push(doc);
      }
      map[key] = staged;
    }
    return map;
  }, [baselineBuckets, bucketKeys, pendingOrderByBucket]);

  const canonicalOrderedDocuments = useMemo(
    () => bucketKeys.flatMap((key) => resolvedBuckets[key] ?? []),
    [bucketKeys, resolvedBuckets]
  );

  const activeDocuments = useMemo(
    () => resolvedBuckets[activeBucketKey] ?? [],
    [activeBucketKey, resolvedBuckets]
  );

  const baselineIndexById = useMemo(() => {
    const map = new Map<string, number>();
    const baseline = baselineBuckets[activeBucketKey] ?? [];
    baseline.forEach((doc, idx) => map.set(doc.id, idx));
    return map;
  }, [activeBucketKey, baselineBuckets]);

  const hasPendingOrder = useMemo(() => {
    for (const key of bucketKeys) {
      const baseline = baselineBuckets[key] ?? [];
      const resolved = resolvedBuckets[key] ?? [];
      if (resolved.length !== baseline.length) return true;
      if (resolved.some((doc, idx) => doc.id !== baseline[idx]?.id)) return true;
    }
    return false;
  }, [baselineBuckets, bucketKeys, resolvedBuckets]);

  const activeCategoryLabel = useMemo(() => {
    if (!categories) return undefined;
    return categories.items.find((item) => item.id === activeBucketKey)?.label ?? activeBucketKey;
  }, [activeBucketKey, categories]);

  const commitBucketOrder = useCallback(
    (bucketKey: string, nextIds: string[]) => {
      const baselineIds = (baselineBuckets[bucketKey] ?? []).map((doc) => doc.id);
      const matchesBaseline =
        nextIds.length === baselineIds.length &&
        nextIds.every((id, idx) => id === baselineIds[idx]);
      setPendingOrderByBucket((prev) => {
        if (matchesBaseline) {
          if (!Object.hasOwn(prev, bucketKey)) return prev;
          const next = { ...prev };
          delete next[bucketKey];
          return next;
        }
        return { ...prev, [bucketKey]: nextIds };
      });
    },
    [baselineBuckets]
  );

  /**
   * Removes a deleted or recategorized document ID from all staged bucket order arrays,
   * dropping any bucket entry whose remaining sequence already matches the baseline order
   * so moving the item back later never leaves a phantom staged reorder.
   */
  const pruneDocFromPendingOrders = useCallback(
    (docId: string) => {
      setPendingOrderByBucket((prev) => {
        let changed = false;
        const next: Record<string, string[]> = {};
        for (const [key, ids] of Object.entries(prev)) {
          const filtered = ids.filter((id) => id !== docId);
          if (filtered.length !== ids.length) {
            changed = true;
          }
          const remainingBaselineIds = (baselineBuckets[key] ?? [])
            .map((doc) => doc.id)
            .filter((id) => id !== docId);
          const matchesBaseline =
            filtered.length === remainingBaselineIds.length &&
            filtered.every((id, idx) => id === remainingBaselineIds[idx]);

          if (filtered.length > 0 && !matchesBaseline) {
            next[key] = filtered;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    },
    [baselineBuckets]
  );

  const resetPendingOrders = useCallback(() => {
    setPendingOrderByBucket({});
  }, []);

  return {
    activeBucketKey,
    activeCategoryLabel,
    activeDocuments,
    baselineBuckets,
    baselineIndexById,
    canonicalOrderedDocuments,
    hasPendingOrder,
    setActiveCategory,
    commitBucketOrder,
    pruneDocFromPendingOrders,
    resetPendingOrders,
  };
}
