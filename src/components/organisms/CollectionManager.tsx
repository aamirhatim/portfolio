import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { FirestoreDocType } from "../../data/datatypes";
import {
  Button,
  Callout,
  ConfirmDialog,
  IconButton,
  Skeleton,
} from "../../design/components";
import { createDocument, deleteDocument, updateDocument } from "../../lib/adminLib";
import { getFieldValue, setFieldValue } from "../../lib/fieldUtils";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { invalidateQueriesByPrefix, invalidateQuery } from "../../lib/hooks/useCachedQuery";
import { QUERY_KEYS } from "../../lib/portfolioQueries";
import { SearchInput } from "../molecules/SearchInput";
import { CollectionForm, FieldConfig } from "../molecules/collection-manager/CollectionForm";
import { CollectionListItem } from "../molecules/collection-manager/CollectionListItem";

export type { FieldConfig };

export interface CollectionManagerProps {
  collectionName: string;
  fields: FieldConfig[];
  disableAdd?: boolean;
  showDetails?: boolean;
  enableSearch?: boolean;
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
  sortDocs,
  onDirtyChange,
}: CollectionManagerProps) {
  const firebaseApp = useFirebaseAppContext();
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
  const noticeTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    onDirtyChange?.(isEditing && isDirty);
  }, [isDirty, isEditing, onDirtyChange]);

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

  // Precompute lowercase value-only search index so keystrokes avoid JSON.stringify
  const searchIndex = useMemo(() => {
    const map = new Map<string, string>();
    for (const doc of sortedDocuments) {
      map.set(doc.id, `${doc.id.toLowerCase()} ${extractSearchText(doc.data)}`);
    }
    return map;
  }, [sortedDocuments]);

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return sortedDocuments;
    return sortedDocuments.filter((doc) => (searchIndex.get(doc.id) ?? "").includes(query));
  }, [searchIndex, searchQuery, sortedDocuments]);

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
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleAddNew = () => {
    let defaultData: Record<string, unknown> = {};
    for (const field of fields) {
      let defaultVal: unknown = "";
      if (field.type === "array") defaultVal = [];
      else if (field.type === "boolean") defaultVal = false;
      else if (field.type === "number") defaultVal = 0;
      else if (field.type === "select") defaultVal = field.options?.[0] ?? "";
      defaultData = setFieldValue(defaultData, field.name, defaultVal);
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
      if (currentDocId) {
        await updateDocument(firebaseApp, collectionName, currentDocId, formData);
        invalidateCacheForCollection(collectionName, currentDocId);
        setDocuments((prev) =>
          prev.map((doc) => (doc.id === currentDocId ? { ...doc, data: formData } : doc))
        );
        showNotice("Document updated.");
      } else {
        const createdId = await createDocument(firebaseApp, collectionName, formData);
        invalidateCacheForCollection(collectionName, createdId);
        setDocuments((prev) => [{ id: createdId, data: formData }, ...prev]);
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
      const numeric = value === "" ? 0 : Number(value);
      parsedValue = Number.isFinite(numeric) ? numeric : 0;
    }
    setIsDirty(true);
    setFormData((prev) => setFieldValue(prev, fieldName, parsedValue));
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

        {enableSearch && (
          <SearchInput
            label="Search documents"
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={`Search ${collectionName}...`}
          />
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        {filteredDocuments.map((doc) => {
          const summaryText = getSummaryText(doc);
          return (
            <CollectionListItem
              key={doc.id}
              doc={doc}
              summaryText={summaryText}
              isExpanded={Boolean(expandedDocs[doc.id])}
              showDetails={showDetails}
              onToggleExpand={() =>
                setExpandedDocs((prev) => ({ ...prev, [doc.id]: !prev[doc.id] }))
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
              : "No documents found in this collection."}
          </div>
        )}
      </div>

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
