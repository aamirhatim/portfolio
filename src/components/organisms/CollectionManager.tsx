import { FormEvent, useCallback, useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { deleteField } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { FirestoreDocType } from "../../data/datatypes";
import { Callout, ConfirmDialog, Skeleton, TabItem } from "../../design/components";
import {
  batchUpdateDocuments,
  createDocument,
  deleteDocument,
  updateDocument,
} from "../../lib/adminLib";
import { getFieldValue, setFieldValue } from "../../lib/fieldUtils";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { invalidateQueriesByPrefix, invalidateQuery } from "../../lib/hooks/useCachedQuery";
import {
  CollectionCategoriesConfig,
  useCollectionBuckets,
} from "../../lib/hooks/useCollectionBuckets";
import { useDragReorder } from "../../lib/hooks/useDragReorder";
import { useStatusNotice } from "../../lib/hooks/useStatusNotice";
import { QUERY_KEYS } from "../../lib/portfolioQueries";
import { CategoryOption } from "../molecules/collection-manager/CategoryMenuButton";
import { CollectionForm, FieldConfig } from "../molecules/collection-manager/CollectionForm";
import { CollectionListItem } from "../molecules/collection-manager/CollectionListItem";
import { CollectionToolbar } from "../molecules/collection-manager/CollectionToolbar";

export type { CategoryOption, CollectionCategoriesConfig, FieldConfig };

export interface CollectionManagerProps {
  collectionName: string;
  fields: FieldConfig[];
  disableAdd?: boolean;
  showDetails?: boolean;
  enableSearch?: boolean;
  enableReorder?: boolean;
  categories?: CollectionCategoriesConfig;
  sortDocs?: (a: FirestoreDocType, b: FirestoreDocType) => number;
  /** Reports whether an edit form or staged reorder currently has unsaved changes. */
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
 * Schema-driven Firestore collection manager with optional category tabs,
 * pointer drag-and-drop staged ordering, value-only search, dirty-state guards,
 * and automatic SPA cache invalidation.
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
  const { statusNotice, showNotice } = useStatusNotice();

  const [documents, setDocuments] = useState<FirestoreDocType[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<{ title: string; message: string } | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [confirmRefreshOpen, setConfirmRefreshOpen] = useState(false);

  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [movingCategoryId, setMovingCategoryId] = useState<string | null>(null);

  const isCollectionBusy = isSavingOrder || isDeleting || Boolean(movingCategoryId);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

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

  const {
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
  } = useCollectionBuckets(sortedDocuments, categories);

  const getCategoryLimit = useCallback(
    (categoryId: string): number | undefined => categories?.maxItems?.[categoryId],
    [categories]
  );

  const isCategoryFull = useCallback(
    (categoryId: string, excludeDocId?: string): boolean => {
      const limit = getCategoryLimit(categoryId);
      if (limit === undefined) return false;
      const bucket = baselineBuckets[categoryId] ?? [];
      const count = excludeDocId
        ? bucket.filter((doc) => doc.id !== excludeDocId).length
        : bucket.length;
      return count >= limit;
    },
    [baselineBuckets, getCategoryLimit]
  );

  const getCategoryLabel = useCallback(
    (categoryId: string): string =>
      categories?.items.find((item) => item.id === categoryId)?.label ?? categoryId,
    [categories]
  );

  const getCategoryLimitMessage = useCallback(
    (categoryId: string): string => {
      const limit = getCategoryLimit(categoryId);
      return `${getCategoryLabel(categoryId)} can contain at most ${limit} items. Move another item out first.`;
    },
    [getCategoryLabel, getCategoryLimit]
  );

  const menuCategoryOptions = useMemo<CategoryOption[] | undefined>(() => {
    if (!categories) return undefined;
    return categories.items.map((item) => {
      const limit = categories.maxItems?.[item.id];
      const count = (baselineBuckets[item.id] ?? []).length;
      return limit !== undefined && count >= limit
        ? { ...item, disabledReason: `Full (${count}/${limit})` }
        : item;
    });
  }, [baselineBuckets, categories]);

  useEffect(() => {
    onDirtyChange?.((isEditing && isDirty) || hasPendingOrder);
  }, [hasPendingOrder, isDirty, isEditing, onDirtyChange]);

  const categoryTabItems = useMemo<TabItem[]>(
    () => (categories ? categories.items.map((item) => ({ id: item.id, label: item.label })) : []),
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

  const activeIds = useMemo(
    () => activeDocuments.map((doc) => doc.id),
    [activeDocuments]
  );

  const handleKeyboardReorderAnnounce = useCallback(
    (docId: string, newIndex: number) => {
      const target = activeDocuments.find((doc) => doc.id === docId);
      const label = target ? getSummaryText(target) : docId;
      showNotice(`Moved "${label}" to position #${newIndex + 1} (unsaved).`);
    },
    [activeDocuments, getSummaryText, showNotice]
  );

  const isSearching = Boolean(searchQuery.trim());

  const {
    dragState,
    dragPreviewIds,
    listContainerRef,
    dragOverlayRef,
    handleDragHandlePointerDown,
    handleKeyboardMove,
  } = useDragReorder({
    enabled: enableReorder && !isSearching,
    isBusy: isCollectionBusy,
    activeBucketKey,
    activeIds,
    onCommitOrder: commitBucketOrder,
    onKeyboardReorder: handleKeyboardReorderAnnounce,
  });

  const executeRefresh = () => {
    setLoading(true);
    setActionError(null);
    resetPendingOrders();
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleRefresh = () => {
    if (isCollectionBusy) return;
    if (hasPendingOrder) {
      setConfirmRefreshOpen(true);
      return;
    }
    executeRefresh();
  };

  const handleAddNew = () => {
    if (isCollectionBusy) return;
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
      const defaultCategoryId = isCategoryFull(activeBucketKey)
        ? (categories.items.find((item) => !isCategoryFull(item.id))?.id ?? activeBucketKey)
        : activeBucketKey;
      const categoryPatch = categories.getCategoryPatch(defaultCategoryId);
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
    if (isCollectionBusy) return;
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
    if (!pendingDelete || isDeleting || isSavingOrder || movingCategoryId) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteDocument(firebaseApp, collectionName, pendingDelete.id);
      invalidateCacheForCollection(collectionName, pendingDelete.id);
      const deletedId = pendingDelete.id;
      const deletedLabel = pendingDelete.label;
      setDocuments((prev) => prev.filter((doc) => doc.id !== deletedId));
      pruneDocFromPendingOrders(deletedId);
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
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      // Note: strips top-level `undefined` keys and converts cleared existing keys to deleteField().
      // Nested dot-notation schema fields (e.g. `degree.short`) are required strings in ADMIN_TABS.
      const cleanData: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(formData)) {
        if (val !== undefined) {
          cleanData[key] = val;
        }
      }

      if (currentDocId) {
        const originalData = documents.find((doc) => doc.id === currentDocId)?.data ?? {};
        if (categories) {
          const originalCategory = categories.getCategory(originalData);
          const nextCategory = categories.getCategory(cleanData);
          if (originalCategory !== nextCategory && isCategoryFull(nextCategory, currentDocId)) {
            setSaveError(getCategoryLimitMessage(nextCategory));
            return;
          }
        }
        const updatePayload: Record<string, unknown> = { ...cleanData };
        for (const [key, val] of Object.entries(formData)) {
          if (val === undefined && Object.hasOwn(originalData, key)) {
            updatePayload[key] = deleteField();
          }
        }
        await updateDocument(firebaseApp, collectionName, currentDocId, updatePayload);
        invalidateCacheForCollection(collectionName, currentDocId);
        if (
          categories &&
          categories.getCategory(originalData) !== categories.getCategory(cleanData)
        ) {
          pruneDocFromPendingOrders(currentDocId);
        }
        setDocuments((prev) =>
          prev.map((doc) => (doc.id === currentDocId ? { ...doc, data: cleanData } : doc))
        );
        showNotice("Document updated.");
      } else {
        if (categories) {
          const nextCategory = categories.getCategory(cleanData);
          if (isCategoryFull(nextCategory)) {
            setSaveError(getCategoryLimitMessage(nextCategory));
            return;
          }
        }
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
    if (!categories || isCollectionBusy) return;
    const currentCategoryId = categories.getCategory(doc.data);
    if (currentCategoryId === targetCategoryId) return;

    if (isCategoryFull(targetCategoryId, doc.id)) {
      const targetLabel = getCategoryLabel(targetCategoryId);
      setActionError({
        title: `${targetLabel} limit reached`,
        message: getCategoryLimitMessage(targetCategoryId),
      });
      return;
    }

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
      pruneDocFromPendingOrders(doc.id);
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

  const handleDiscardOrder = () => {
    if (isCollectionBusy) return;
    resetPendingOrders();
    setActionError(null);
  };

  // Saves a globally unique 1..N sequence across all buckets (`[...selected, ...projects, ...archive]`)
  // so `/` and `/projects` queries remain collision-free. Only writes docs whose `order` changed.
  const handleSaveOrder = async () => {
    if (!hasPendingOrder || isCollectionBusy) return;
    const updates: Array<{ id: string; order: number }> = [];
    canonicalOrderedDocuments.forEach((doc, idx) => {
      const nextOrder = idx + 1;
      if (doc.data.order !== nextOrder) {
        updates.push({ id: doc.id, order: nextOrder });
      }
    });

    if (updates.length === 0) {
      resetPendingOrders();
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
      resetPendingOrders();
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
      <div
        role="status"
        aria-label={`Loading ${collectionName}`}
        aria-busy="true"
        className="flex flex-col gap-3"
      >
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

  const docsById = new Map(filteredDocuments.map((doc) => [doc.id, doc]));
  const displayList =
    dragState && dragPreviewIds && !isSearching
      ? dragPreviewIds
          .map((id) => docsById.get(id))
          .filter((doc): doc is FirestoreDocType => Boolean(doc))
      : filteredDocuments;
  const showPreviewNumbers =
    !isSearching && (Boolean(categories) || hasPendingOrder || Boolean(dragState));

  const draggedDoc = dragState
    ? activeDocuments.find((doc) => doc.id === dragState.id)
    : undefined;
  const draggedIndex =
    dragState && dragPreviewIds ? dragPreviewIds.indexOf(dragState.id) : -1;
  const draggedPreviewOrder = draggedIndex >= 0 ? draggedIndex + 1 : undefined;
  const draggedBaselineIdx = draggedDoc ? baselineIndexById.get(draggedDoc.id) : undefined;
  const isDraggedOrderChanged = draggedDoc
    ? categories
      ? draggedPreviewOrder !== undefined &&
        draggedBaselineIdx !== undefined &&
        draggedBaselineIdx !== draggedIndex
      : draggedPreviewOrder !== undefined && draggedDoc.data.order !== draggedPreviewOrder
    : false;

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

      <CollectionToolbar
        collectionName={collectionName}
        itemCount={filteredDocuments.length}
        disableAdd={disableAdd}
        showDetails={showDetails}
        enableSearch={enableSearch}
        searchQuery={searchQuery}
        hasPendingOrder={hasPendingOrder}
        isBusy={isCollectionBusy}
        isSavingOrder={isSavingOrder}
        categoryTabs={
          categories
            ? {
                items: categoryTabItems,
                activeId: activeBucketKey,
                activeLabel: activeCategoryLabel ?? collectionName,
                ariaLabel: categories.ariaLabel,
                idPrefix: categoryTabsId,
                onChange: (nextId) => {
                  setActiveCategory(nextId);
                  setExpandedDocs({});
                },
              }
            : undefined
        }
        onSearchChange={setSearchQuery}
        onAddNew={handleAddNew}
        onRefresh={handleRefresh}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleContractAll}
        onDiscardOrder={handleDiscardOrder}
        onSaveOrder={() => void handleSaveOrder()}
      />

      <div
        ref={listContainerRef}
        id={categories ? `${categoryTabsId}-panel` : undefined}
        role={categories ? "tabpanel" : undefined}
        aria-labelledby={categories ? `${categoryTabsId}-tab-${activeBucketKey}` : undefined}
        className="flex flex-col gap-2.5"
      >
        {displayList.map((doc, index) => {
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
              canReorder={enableReorder && !isSearching && !isCollectionBusy}
              reorderDisabledReason={
                isSearching ? `Clear search to reorder ${collectionName}` : undefined
              }
              isSavingOrder={isSavingOrder}
              previewOrder={stagedOrder}
              isOrderChanged={isOrderChanged}
              categoryOptions={menuCategoryOptions}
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
        })}

        {filteredDocuments.length === 0 && (
          <div className="rounded-[var(--ds-radius-sm)] border border-dashed border-(--ds-border-strong) p-8 text-center ds-font-sans text-sm text-(--ds-ink-muted)">
            {searchQuery.trim()
              ? `No documents match "${searchQuery.trim()}".`
              : categories
                ? `No items in ${activeCategoryLabel ?? activeBucketKey} yet.`
                : "No documents found in this collection."}
          </div>
        )}
      </div>

      {dragState &&
        draggedDoc &&
        createPortal(
          <div
            ref={dragOverlayRef}
            aria-hidden="true"
            data-cursor-surface="paper"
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
              previewOrder={draggedPreviewOrder}
              isOrderChanged={isDraggedOrderChanged}
              categoryOptions={categories?.items}
              currentCategoryId={categories ? categories.getCategory(draggedDoc.data) : undefined}
              onToggleExpand={() => undefined}
              onMoveCategory={categories ? () => undefined : undefined}
              onEdit={() => undefined}
              onDelete={() => undefined}
            />
          </div>,
          document.body
        )}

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

      <ConfirmDialog
        open={confirmRefreshOpen}
        title="Refresh and discard order changes?"
        eyebrow={collectionName}
        description="You have unsaved drag-and-drop order changes. Refreshing now will discard them."
        confirmLabel="Discard & Refresh"
        destructive
        onConfirm={() => {
          setConfirmRefreshOpen(false);
          executeRefresh();
        }}
        onCancel={() => setConfirmRefreshOpen(false)}
      />
    </div>
  );
}
