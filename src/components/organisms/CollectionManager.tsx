import {
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { deleteField } from "firebase/firestore";
import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  Plus,
  RefreshCw,
  Save,
} from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { FirestoreDocType } from "../../data/datatypes";
import {
  Button,
  Callout,
  ConfirmDialog,
  IconButton,
  Skeleton,
  TabItem,
  Tabs,
} from "../../design/components";
import {
  batchUpdateDocuments,
  createDocument,
  deleteDocument,
  updateDocument,
} from "../../lib/adminLib";
import { getFieldValue, setFieldValue } from "../../lib/fieldUtils";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { invalidateQueriesByPrefix, invalidateQuery } from "../../lib/hooks/useCachedQuery";
import { QUERY_KEYS } from "../../lib/portfolioQueries";
import { SearchInput } from "../molecules/SearchInput";
import { CollectionForm, FieldConfig } from "../molecules/collection-manager/CollectionForm";
import { CategoryOption } from "../molecules/collection-manager/CategoryMenuButton";
import { CollectionListItem } from "../molecules/collection-manager/CollectionListItem";

export type { CategoryOption };

export interface CollectionCategoriesConfig {
  /** Ordered category tabs (no "All" tab). First item is active by default. */
  items: CategoryOption[];
  /** Accessible name for the category tablist. */
  ariaLabel: string;
  /** Maps a document's data to one of the configured category IDs. */
  getCategory: (data: Record<string, unknown>) => string;
  /** Returns Firestore fields to update when moving a document to `categoryId`. */
  getCategoryPatch: (categoryId: string) => Record<string, unknown>;
}

interface ActiveDragState {
  id: string;
  left: number;
  width: number;
  height: number;
  initialTop: number;
  pointerOffsetY: number;
}

const ALL_BUCKET_KEY = "__all__";

export type { FieldConfig };

export interface CollectionManagerProps {
  collectionName: string;
  fields: FieldConfig[];
  disableAdd?: boolean;
  showDetails?: boolean;
  enableSearch?: boolean;
  enableReorder?: boolean;
  categories?: CollectionCategoriesConfig;
  sortDocs?: (a: FirestoreDocType, b: FirestoreDocType) => number;
  /** Reports whether an edit form currently has unsaved changes to parent tab guards. */
  onDirtyChange?: (dirty: boolean) => void;
}

function invalidateCacheForCollection(collectionName: string, docId?: string | null): void {
  switch (collectionName) {
    case "projects":
      invalidateQueriesByPrefix("projects:");
      if (docId) {
        invalidateQuery(`project:${docId}`);
      }
      break;
    case "aboutme":
      invalidateQuery(QUERY_KEYS.about);
      break;
    case "jobs":
      invalidateQuery(QUERY_KEYS.jobs);
      break;
    case "patents":
      invalidateQuery(QUERY_KEYS.patents);
      break;
    case "education":
      invalidateQuery(QUERY_KEYS.education);
      break;
    default:
      break;
  }
}

function extractSearchText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value).toLowerCase();
  }
  if (Array.isArray(value)) {
    return value.map(extractSearchText).join(" ");
  }
  if (typeof value === "object") {
    return Object.values(value).map(extractSearchText).join(" ");
  }
  return "";
}

/**
 * Schema-driven Firestore collection manager with value-only search index, local state updates
 * after writes, dirty-state cancel guard, and automatic SPA cache invalidation.
 */
export function CollectionManager({
  collectionName,
  fields,
  disableAdd = false,
  showDetails = true,
  enableSearch = false,
  enableReorder = false,
  categories,
  sortDocs,
  onDirtyChange,
}: CollectionManagerProps) {
  const firebaseApp = useFirebaseAppContext();
  const categoryTabsId = useId();
  const [documents, setDocuments] = useState<FirestoreDocType[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<{ title: string; message: string } | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>(
    () => categories?.items[0]?.id ?? ALL_BUCKET_KEY
  );
  const [pendingOrderByBucket, setPendingOrderByBucket] = useState<Record<string, string[]>>({});
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [dragPreviewIds, setDragPreviewIds] = useState<string[] | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [movingCategoryId, setMovingCategoryId] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | undefined>(undefined);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const dragOverlayRef = useRef<HTMLDivElement | null>(null);
  const dragPreviewIdsRef = useRef<string[] | null>(null);
  const lastPointerYRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
      if (noticeTimerRef.current !== undefined) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, [onDirtyChange]);

  const showNotice = useCallback((message: string) => {
    setStatusNotice(message);
    if (noticeTimerRef.current !== undefined) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = undefined;
      setStatusNotice(null);
    }, 3000);
  }, []);

  useEffect(() => {
    let active = true;

    getDocumentsFromCollection(firebaseApp, collectionName)
      .then((docs) => {
        if (!active) return;
        setDocuments(docs);
        setActionError(null);
      })
      .catch((error) => {
        console.error(`Error loading "${collectionName}":`, error);
        if (active) {
          setActionError({
            title: "Could not load documents",
            message: `Failed to load documents from "${collectionName}".`,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [collectionName, firebaseApp, refreshTrigger]);

  const sortedDocuments = useMemo(() => {
    if (!sortDocs) return documents;
    return [...documents].sort(sortDocs);
  }, [documents, sortDocs]);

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

  useEffect(() => {
    onDirtyChange?.((isEditing && isDirty) || hasPendingOrder);
  }, [hasPendingOrder, isDirty, isEditing, onDirtyChange]);

  const categoryTabItems = useMemo<TabItem[]>(
    () =>
      categories
        ? categories.items.map((item) => ({
            id: item.id,
            label: item.label,
          }))
        : [],
    [categories]
  );

  // Precompute lowercase value-only search index so keystrokes avoid JSON.stringify
  const searchIndex = useMemo(() => {
    const map = new Map<string, string>();
    for (const doc of activeDocuments) {
      map.set(doc.id, `${doc.id.toLowerCase()} ${extractSearchText(doc.data)}`);
    }
    return map;
  }, [activeDocuments]);

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return activeDocuments;
    return activeDocuments.filter((doc) => (searchIndex.get(doc.id) ?? "").includes(query));
  }, [activeDocuments, searchIndex, searchQuery]);

  const summaryField = useMemo(
    () =>
      fields.find((f) => f.name === "title" || f.name === "name" || f.name === "school") ??
      fields[0],
    [fields]
  );

  const getSummaryText = useCallback(
    (doc: FirestoreDocType): string => {
      if (!summaryField) return doc.id;
      const raw = getFieldValue(doc.data, summaryField.name);
      if (typeof raw === "string" && raw.trim().length > 0) return raw;
      if (typeof raw === "number") return String(raw);
      return doc.id;
    },
    [summaryField]
  );

  const handleRefresh = () => {
    setLoading(true);
    setActionError(null);
    setPendingOrderByBucket({});
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleAddNew = () => {
    let defaultData: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.type === "number" && !field.required) continue;
      let defaultVal: unknown = "";
      if (field.type === "array") defaultVal = [];
      else if (field.type === "boolean") defaultVal = false;
      else if (field.type === "number") defaultVal = 0;
      else if (field.type === "select") defaultVal = field.options?.[0] ?? "";
      defaultData = setFieldValue(defaultData, field.name, defaultVal);
    }
    if (categories) {
      const categoryPatch = categories.getCategoryPatch(activeBucketKey);
      for (const [key, val] of Object.entries(categoryPatch)) {
        defaultData = setFieldValue(defaultData, key, val);
      }
    }
    setSaveError(null);
    setFormData(defaultData);
    setCurrentDocId(null);
    setIsDirty(false);
    setIsEditing(true);
  };

  const handleEdit = (doc: FirestoreDocType) => {
    setSaveError(null);
    setFormData(doc.data);
    setCurrentDocId(doc.id);
    setIsDirty(false);
    setIsEditing(true);
  };

  const handleRequestCancel = () => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    setSaveError(null);
    setIsDirty(false);
    setIsEditing(false);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteDocument(firebaseApp, collectionName, pendingDelete.id);
      invalidateCacheForCollection(collectionName, pendingDelete.id);
      const deletedId = pendingDelete.id;
      const deletedLabel = pendingDelete.label;
      setDocuments((prev) => prev.filter((doc) => doc.id !== deletedId));
      setPendingDelete(null);
      showNotice(`Deleted "${deletedLabel}".`);
    } catch (error) {
      console.error("Delete error:", error);
      setActionError({
        title: "Could not delete document",
        message: "Failed to delete document. Please verify your permissions and try again.",
      });
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    try {
      const cleanData: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(formData)) {
        if (val !== undefined) {
          cleanData[key] = val;
        }
      }

      if (currentDocId) {
        const originalData = documents.find((doc) => doc.id === currentDocId)?.data ?? {};
        const updatePayload: Record<string, unknown> = { ...cleanData };
        for (const [key, val] of Object.entries(formData)) {
          if (val === undefined && Object.hasOwn(originalData, key)) {
            updatePayload[key] = deleteField();
          }
        }
        await updateDocument(firebaseApp, collectionName, currentDocId, updatePayload);
        invalidateCacheForCollection(collectionName, currentDocId);
        setDocuments((prev) =>
          prev.map((doc) => (doc.id === currentDocId ? { ...doc, data: cleanData } : doc))
        );
        showNotice("Document updated.");
      } else {
        const createdId = await createDocument(firebaseApp, collectionName, cleanData);
        invalidateCacheForCollection(collectionName, createdId);
        setDocuments((prev) => [{ id: createdId, data: cleanData }, ...prev]);
        showNotice("Document created.");
      }
      setIsDirty(false);
      setIsEditing(false);
    } catch (error) {
      console.error("Save error:", error);
      setSaveError("Failed to save document. Please check your permissions and field values.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFieldChange = (
    fieldName: string,
    value: unknown,
    type: FieldConfig["type"]
  ) => {
    let parsedValue = value;
    if (type === "number") {
      const fieldConfig = fields.find((field) => field.name === fieldName);
      const isRequired = Boolean(fieldConfig?.required);
      if (value === "") {
        parsedValue = isRequired ? 0 : undefined;
      } else {
        const numeric = Number(value);
        parsedValue = Number.isFinite(numeric) ? numeric : isRequired ? 0 : undefined;
      }
    }
    setIsDirty(true);
    setFormData((prev) => setFieldValue(prev, fieldName, parsedValue));
  };

  const handleMoveCategory = async (doc: FirestoreDocType, targetCategoryId: string) => {
    if (!categories || movingCategoryId) return;
    const currentCategoryId = categories.getCategory(doc.data);
    if (currentCategoryId === targetCategoryId) return;

    const patch = categories.getCategoryPatch(targetCategoryId);
    const label = getSummaryText(doc);
    const targetLabel =
      categories.items.find((item) => item.id === targetCategoryId)?.label ?? targetCategoryId;

    setMovingCategoryId(doc.id);
    setActionError(null);
    try {
      await updateDocument(firebaseApp, collectionName, doc.id, patch);
      invalidateCacheForCollection(collectionName, doc.id);
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id ? { ...item, data: { ...item.data, ...patch } } : item
        )
      );
      showNotice(`Moved "${label}" to ${targetLabel}.`);
    } catch (error) {
      console.error("Category move error:", error);
      setActionError({
        title: "Could not move item",
        message: `Failed to move "${label}" to ${targetLabel}. Please verify your permissions and try again.`,
      });
    } finally {
      setMovingCategoryId(null);
    }
  };

  const commitStagedOrder = useCallback(
    (nextIds: string[]) => {
      const baselineIds = (baselineBuckets[activeBucketKey] ?? []).map((doc) => doc.id);
      const matchesBaseline =
        nextIds.length === baselineIds.length &&
        nextIds.every((id, idx) => id === baselineIds[idx]);
      setPendingOrderByBucket((prev) => {
        if (matchesBaseline) {
          if (!Object.hasOwn(prev, activeBucketKey)) return prev;
          const next = { ...prev };
          delete next[activeBucketKey];
          return next;
        }
        return { ...prev, [activeBucketKey]: nextIds };
      });
    },
    [activeBucketKey, baselineBuckets]
  );

  const handleDragHandlePointerDown = (
    docId: string,
    event: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (!enableReorder || isSavingOrder || searchQuery.trim()) return;
    const rowEl = event.currentTarget.closest("[data-doc-id]") as HTMLElement | null;
    if (!rowEl) return;

    event.preventDefault();
    const rowRect = rowEl.getBoundingClientRect();
    const headerEl = rowEl.firstElementChild as HTMLElement | null;
    const compactHeight = headerEl ? headerEl.getBoundingClientRect().height : rowRect.height;
    const initialIds = activeDocuments.map((doc) => doc.id);

    lastPointerYRef.current = event.clientY;
    dragPreviewIdsRef.current = initialIds;
    setDragPreviewIds(initialIds);
    setDragState({
      id: docId,
      left: rowRect.left,
      width: rowRect.width,
      height: compactHeight,
      initialTop: rowRect.top,
      pointerOffsetY: Math.min(event.clientY - rowRect.top, compactHeight / 2),
    });
  };

  useEffect(() => {
    if (!dragState) return undefined;

    let rafId = 0;

    const updateOverlayAndSlot = (clientY: number) => {
      const overlay = dragOverlayRef.current;
      if (overlay) {
        const deltaY = clientY - dragState.pointerOffsetY - dragState.initialTop;
        overlay.style.transform = `translate3d(0, ${deltaY}px, 0)`;
      }

      const container = listContainerRef.current;
      const currentIds = dragPreviewIdsRef.current;
      if (!container || !currentIds) return;

      const dragCenterY = clientY - dragState.pointerOffsetY + dragState.height / 2;
      const nonDraggedEls = Array.from(
        container.querySelectorAll<HTMLElement>("[data-doc-id]")
      ).filter((el) => el.dataset.docId !== dragState.id);

      let insertIndex = 0;
      for (const el of nonDraggedEls) {
        const rect = el.getBoundingClientRect();
        if (dragCenterY > rect.top + rect.height / 2) {
          insertIndex += 1;
        }
      }

      const currentIndex = currentIds.indexOf(dragState.id);
      if (currentIndex === -1 || currentIndex === insertIndex) return;

      const nextIds = [...currentIds];
      nextIds.splice(currentIndex, 1);
      nextIds.splice(insertIndex, 0, dragState.id);
      dragPreviewIdsRef.current = nextIds;
      setDragPreviewIds(nextIds);
    };

    const tickAutoScroll = () => {
      const pointerY = lastPointerYRef.current;
      const edgeThreshold = 72;
      let scrollDelta = 0;
      if (pointerY < edgeThreshold) {
        scrollDelta = -Math.ceil(((edgeThreshold - pointerY) / edgeThreshold) * 14);
      } else if (pointerY > window.innerHeight - edgeThreshold) {
        const dist = pointerY - (window.innerHeight - edgeThreshold);
        scrollDelta = Math.ceil((dist / edgeThreshold) * 14);
      }
      if (scrollDelta !== 0) {
        window.scrollBy({ top: scrollDelta });
        updateOverlayAndSlot(pointerY);
      }
      rafId = window.requestAnimationFrame(tickAutoScroll);
    };

    const clearDrag = () => {
      dragPreviewIdsRef.current = null;
      setDragPreviewIds(null);
      setDragState(null);
    };

    const handlePointerMove = (event: PointerEvent) => {
      lastPointerYRef.current = event.clientY;
      updateOverlayAndSlot(event.clientY);
    };

    const handlePointerUp = () => {
      const finalIds = dragPreviewIdsRef.current;
      if (finalIds) {
        commitStagedOrder(finalIds);
      }
      clearDrag();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearDrag();
      }
    };

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "grabbing";

    // Sync initial overlay transform immediately on drag start
    updateOverlayAndSlot(lastPointerYRef.current);
    rafId = window.requestAnimationFrame(tickAutoScroll);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", clearDrag);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", clearDrag);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [commitStagedOrder, dragState]);

  const handleKeyboardMove = (docId: string, direction: -1 | 1) => {
    if (isSavingOrder || searchQuery.trim()) return;
    const currentIds = activeDocuments.map((doc) => doc.id);
    const fromIndex = currentIds.indexOf(docId);
    const targetIndex = fromIndex + direction;
    if (fromIndex < 0 || targetIndex < 0 || targetIndex >= currentIds.length) return;

    const nextIds = [...currentIds];
    [nextIds[fromIndex], nextIds[targetIndex]] = [nextIds[targetIndex], nextIds[fromIndex]];
    commitStagedOrder(nextIds);
  };

  const handleDiscardOrder = () => {
    setPendingOrderByBucket({});
    setActionError(null);
  };

  const handleSaveOrder = async () => {
    if (!hasPendingOrder || isSavingOrder) return;
    const updates: Array<{ id: string; order: number }> = [];
    canonicalOrderedDocuments.forEach((doc, idx) => {
      const nextOrder = idx + 1;
      if (doc.data.order !== nextOrder) {
        updates.push({ id: doc.id, order: nextOrder });
      }
    });

    if (updates.length === 0) {
      setPendingOrderByBucket({});
      return;
    }

    const nextOrders = new Map(updates.map((u) => [u.id, u.order]));
    setIsSavingOrder(true);
    setActionError(null);
    try {
      await batchUpdateDocuments(
        firebaseApp,
        collectionName,
        updates.map((u) => ({ id: u.id, data: { order: u.order } }))
      );
      invalidateCacheForCollection(collectionName);
      setDocuments((prev) =>
        prev.map((doc) => {
          const nextOrder = nextOrders.get(doc.id);
          return nextOrder !== undefined
            ? { ...doc, data: { ...doc.data, order: nextOrder } }
            : doc;
        })
      );
      setPendingOrderByBucket({});
      showNotice(
        `Saved order for ${updates.length} ${updates.length === 1 ? "item" : "items"}.`
      );
    } catch (error) {
      console.error("Save order error:", error);
      setActionError({
        title: "Could not save order",
        message: "Failed to save the new order. Your changes are still staged—please try again.",
      });
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleExpandAll = () => {
    const next: Record<string, boolean> = {};
    for (const doc of filteredDocuments) {
      next[doc.id] = true;
    }
    setExpandedDocs(next);
  };

  const handleContractAll = () => {
    setExpandedDocs({});
  };

  if (loading && !isEditing) {
    return (
      <div role="status" aria-label={`Loading ${collectionName}`} aria-busy="true" className="flex flex-col gap-3">
        <Skeleton variant="block" className="h-14!" />
        <Skeleton variant="block" className="h-14!" />
        <Skeleton variant="block" className="h-14!" />
      </div>
    );
  }

  if (isEditing) {
    return (
      <>
        <CollectionForm
          currentDocId={currentDocId}
          fields={fields}
          formData={formData}
          error={saveError}
          isSaving={isSaving}
          onSave={handleSave}
          onCancel={handleRequestCancel}
          onFieldChange={handleFieldChange}
        />

        <ConfirmDialog
          open={confirmDiscardOpen}
          title="Discard unsaved changes?"
          eyebrow={collectionName}
          description="You have unsaved edits in this document. Leaving now will discard them."
          confirmLabel="Discard"
          destructive
          onConfirm={() => {
            setConfirmDiscardOpen(false);
            setSaveError(null);
            setIsDirty(false);
            setIsEditing(false);
          }}
          onCancel={() => setConfirmDiscardOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {actionError && (
        <Callout variant="error" title={actionError.title}>
          {actionError.message}
        </Callout>
      )}

      {statusNotice && (
        <p role="status" className="ds-font-mono text-xs text-(--ds-status-success-text) m-0">
          {statusNotice}
        </p>
      )}

      {categories ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ds-border-subtle) pb-2">
          <Tabs
            items={categoryTabItems}
            activeId={activeBucketKey}
            onChange={(nextId) => {
              setActiveCategory(nextId);
              setExpandedDocs({});
            }}
            ariaLabel={categories.ariaLabel}
            selectionMode="automatic"
            idPrefix={categoryTabsId}
            className="border-b-0 -mb-2.5"
          />

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {hasPendingOrder && (
              <div
                role="region"
                aria-label="Unsaved order changes"
                className="flex items-center gap-2 shrink-0"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSavingOrder}
                  onClick={handleDiscardOrder}
                >
                  Discard
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leadingIcon={<Save size={15} />}
                  isLoading={isSavingOrder}
                  onClick={() => void handleSaveOrder()}
                >
                  Save Order
                </Button>
              </div>
            )}

            {enableSearch && (
              <SearchInput
                label="Search documents"
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={`Search ${collectionName}...`}
              />
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              {!disableAdd && (
                <IconButton
                  icon={<Plus size={15} />}
                  label={`Add new to ${categories.items.find((i) => i.id === activeBucketKey)?.label ?? collectionName}`}
                  variant="primary"
                  onClick={handleAddNew}
                />
              )}

              <IconButton
                icon={<RefreshCw size={15} />}
                label={`Refresh ${collectionName}`}
                variant="secondary"
                onClick={handleRefresh}
              />

              {showDetails && filteredDocuments.length > 0 && (
                <>
                  <IconButton
                    icon={<ListChevronsUpDown size={16} />}
                    label="Expand all documents"
                    variant="secondary"
                    onClick={handleExpandAll}
                  />
                  <IconButton
                    icon={<ListChevronsDownUp size={16} />}
                    label="Collapse all documents"
                    variant="secondary"
                    onClick={handleContractAll}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            {!disableAdd && (
              <Button
                variant="primary"
                size="sm"
                leadingIcon={<Plus size={15} />}
                onClick={handleAddNew}
              >
                Add New
              </Button>
            )}

            <IconButton
              icon={<RefreshCw size={15} />}
              label={`Refresh ${collectionName}`}
              variant="secondary"
              onClick={handleRefresh}
            />

            {showDetails && filteredDocuments.length > 0 && (
              <>
                <IconButton
                  icon={<ListChevronsUpDown size={16} />}
                  label="Expand all documents"
                  variant="secondary"
                  onClick={handleExpandAll}
                />
                <IconButton
                  icon={<ListChevronsDownUp size={16} />}
                  label="Collapse all documents"
                  variant="secondary"
                  onClick={handleContractAll}
                />
              </>
            )}

            <span className="ds-font-mono text-[11px] uppercase tracking-[0.1em] text-(--ds-ink-muted) ml-1 hidden sm:inline">
              {filteredDocuments.length} {filteredDocuments.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {hasPendingOrder && (
              <div
                role="region"
                aria-label="Unsaved order changes"
                className="flex items-center gap-2 shrink-0"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSavingOrder}
                  onClick={handleDiscardOrder}
                >
                  Discard
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leadingIcon={<Save size={15} />}
                  isLoading={isSavingOrder}
                  onClick={() => void handleSaveOrder()}
                >
                  Save Order
                </Button>
              </div>
            )}

            {enableSearch && (
              <SearchInput
                label="Search documents"
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={`Search ${collectionName}...`}
              />
            )}
          </div>
        </div>
      )}

      <div
        ref={listContainerRef}
        id={categories ? `${categoryTabsId}-panel` : undefined}
        role={categories ? "tabpanel" : undefined}
        aria-labelledby={categories ? `${categoryTabsId}-tab-${activeBucketKey}` : undefined}
        className="flex flex-col gap-2.5"
      >
        {(() => {
          const isSearching = Boolean(searchQuery.trim());
          const docsById = new Map(filteredDocuments.map((doc) => [doc.id, doc]));
          const displayList =
            dragState && dragPreviewIds && !isSearching
              ? dragPreviewIds
                  .map((id) => docsById.get(id))
                  .filter((doc): doc is FirestoreDocType => Boolean(doc))
              : filteredDocuments;
          const showPreviewNumbers =
            !isSearching && (Boolean(categories) || hasPendingOrder || Boolean(dragState));

          return displayList.map((doc, index) => {
            const summaryText = getSummaryText(doc);
            const stagedOrder = showPreviewNumbers ? index + 1 : undefined;
            const baselineIdx = baselineIndexById.get(doc.id);
            const isOrderChanged = categories
              ? stagedOrder !== undefined && baselineIdx !== undefined && baselineIdx !== index
              : stagedOrder !== undefined && doc.data.order !== stagedOrder;
            const currentCatId = categories ? categories.getCategory(doc.data) : undefined;

            if (dragState && doc.id === dragState.id) {
              return (
                <div
                  key={doc.id}
                  data-doc-id={doc.id}
                  data-drag-placeholder=""
                  aria-hidden="true"
                  style={{ height: `${dragState.height}px` }}
                  className="flex items-center justify-between gap-3 rounded-[var(--ds-radius-sm)] border-2 border-dashed border-(--ds-accent-solid) bg-(--ds-accent-soft)/45 px-4 transition-colors duration-150"
                >
                  <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-accent-text)">
                    Drop at position #{index + 1}
                  </span>
                </div>
              );
            }

            return (
              <CollectionListItem
                key={doc.id}
                doc={doc}
                summaryText={summaryText}
                isExpanded={Boolean(expandedDocs[doc.id])}
                showDetails={showDetails}
                showReorder={enableReorder}
                canReorder={enableReorder && !isSearching && !isSavingOrder}
                reorderDisabledReason={
                  isSearching ? `Clear search to reorder ${collectionName}` : undefined
                }
                isSavingOrder={isSavingOrder}
                previewOrder={stagedOrder}
                isOrderChanged={isOrderChanged}
                categoryOptions={categories?.items}
                currentCategoryId={currentCatId}
                isMovingCategory={movingCategoryId === doc.id}
                onToggleExpand={() =>
                  setExpandedDocs((prev) => ({ ...prev, [doc.id]: !prev[doc.id] }))
                }
                onDragHandlePointerDown={handleDragHandlePointerDown}
                onKeyboardMove={handleKeyboardMove}
                onMoveCategory={
                  categories
                    ? (targetCategoryId) => void handleMoveCategory(doc, targetCategoryId)
                    : undefined
                }
                onEdit={() => handleEdit(doc)}
                onDelete={() => setPendingDelete({ id: doc.id, label: summaryText })}
              />
            );
          });
        })()}

        {filteredDocuments.length === 0 && (
          <div className="rounded-[var(--ds-radius-sm)] border border-dashed border-(--ds-border-strong) p-8 text-center ds-font-sans text-sm text-(--ds-ink-muted)">
            {searchQuery.trim()
              ? `No documents match "${searchQuery.trim()}".`
              : categories
                ? `No items in ${categories.items.find((i) => i.id === activeBucketKey)?.label ?? activeBucketKey} yet.`
                : "No documents found in this collection."}
          </div>
        )}
      </div>

      {dragState &&
        (() => {
          const draggedDoc = activeDocuments.find((doc) => doc.id === dragState.id);
          if (!draggedDoc) return null;
          const draggedIndex = dragPreviewIds ? dragPreviewIds.indexOf(dragState.id) : -1;
          const previewOrder = draggedIndex >= 0 ? draggedIndex + 1 : undefined;
          const baselineIdx = baselineIndexById.get(draggedDoc.id);
          const isOrderChanged = categories
            ? previewOrder !== undefined &&
              baselineIdx !== undefined &&
              baselineIdx !== draggedIndex
            : previewOrder !== undefined && draggedDoc.data.order !== previewOrder;
          return createPortal(
            <div
              ref={dragOverlayRef}
              aria-hidden="true"
              style={{
                position: "fixed",
                top: `${dragState.initialTop}px`,
                left: `${dragState.left}px`,
                width: `${dragState.width}px`,
                zIndex: 60,
                pointerEvents: "none",
                willChange: "transform",
              }}
            >
              <CollectionListItem
                doc={draggedDoc}
                summaryText={getSummaryText(draggedDoc)}
                isExpanded={false}
                showDetails={showDetails}
                showReorder={enableReorder}
                canReorder={false}
                isOverlay
                previewOrder={previewOrder}
                isOrderChanged={isOrderChanged}
                categoryOptions={categories?.items}
                currentCategoryId={categories ? categories.getCategory(draggedDoc.data) : undefined}
                onToggleExpand={() => undefined}
                onMoveCategory={categories ? () => undefined : undefined}
                onEdit={() => undefined}
                onDelete={() => undefined}
              />
            </div>,
            document.body
          );
        })()}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete document?"
        eyebrow={collectionName}
        description={
          <>
            Permanently remove <strong>{pendingDelete?.label}</strong> from{" "}
            <span className="ds-font-mono">{collectionName}</span>? This action cannot be undone.
          </>
        }
        confirmLabel="Delete"
        destructive
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
