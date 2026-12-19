import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { FirestoreDocType } from "../../data/datatypes";
import {
  Button,
  Callout,
  ConfirmDialog,
  IconButton,
  Input,
  Skeleton,
} from "../../design/components";
import { createDocument, deleteDocument, updateDocument } from "../../lib/adminLib";
import { getFieldValue, setFieldValue } from "../../lib/fieldUtils";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { invalidateQueriesByPrefix, invalidateQuery } from "../../lib/hooks/useCachedQuery";
import { QUERY_KEYS } from "../../lib/portfolioQueries";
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

/**
 * Schema-driven Firestore collection manager with search, sorting, accessible delete confirmation,
 * and automatic SPA query-cache invalidation on writes.
 */
export function CollectionManager({
  collectionName,
  fields,
  disableAdd = false,
  showDetails = true,
  enableSearch = false,
  sortDocs,
}: CollectionManagerProps) {
  const firebaseApp = useFirebaseAppContext();
  const [documents, setDocuments] = useState<FirestoreDocType[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});

  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const refreshDocs = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const docs = await getDocumentsFromCollection(firebaseApp, collectionName);
    if (docs) {
      setDocuments(docs);
    } else {
      setLoadError(`Failed to load documents from "${collectionName}".`);
    }
    setLoading(false);
  }, [collectionName, firebaseApp]);

  useEffect(() => {
    let active = true;
    getDocumentsFromCollection(firebaseApp, collectionName).then((docs) => {
      if (!active) return;
      if (docs) {
        setDocuments(docs);
      } else {
        setLoadError(`Failed to load documents from "${collectionName}".`);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [collectionName, firebaseApp]);

  const sortedDocuments = useMemo(() => {
    if (!sortDocs) return documents;
    return [...documents].sort(sortDocs);
  }, [documents, sortDocs]);

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return sortedDocuments;
    return sortedDocuments.filter((doc) =>
      JSON.stringify(doc.data).toLowerCase().includes(query)
    );
  }, [sortedDocuments, searchQuery]);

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
    setIsEditing(true);
  };

  const handleEdit = (doc: FirestoreDocType) => {
    setSaveError(null);
    setFormData(doc.data);
    setCurrentDocId(doc.id);
    setIsEditing(true);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteDocument(firebaseApp, collectionName, pendingDelete.id);
      invalidateCacheForCollection(collectionName, pendingDelete.id);
      setPendingDelete(null);
      await refreshDocs();
    } catch (error) {
      console.error("Delete error:", error);
      setLoadError("Failed to delete document. Please verify your permissions and try again.");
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
      let targetDocId = currentDocId;
      if (currentDocId) {
        await updateDocument(firebaseApp, collectionName, currentDocId, formData);
      } else {
        targetDocId = await createDocument(firebaseApp, collectionName, formData);
      }
      invalidateCacheForCollection(collectionName, targetDocId);
      setIsEditing(false);
      await refreshDocs();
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
      parsedValue = value === "" ? 0 : Number(value);
    }
    if (type === "array") {
      parsedValue = Array.isArray(value)
        ? value
        : typeof value === "string"
          ? value
              .split(",")
              .map((s) => s.trim())
              .filter((s) => s !== "")
          : [];
    }

    setFormData((prev) => setFieldValue(prev, fieldName, parsedValue));
  };

  const handleExpandAll = () => {
    const next: Record<string, boolean> = {};
    for (const doc of documents) {
      next[doc.id] = true;
    }
    setExpandedDocs(next);
  };

  const handleContractAll = () => {
    setExpandedDocs({});
  };

  if (loading && !isEditing) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3">
        <Skeleton variant="block" className="!h-14" />
        <Skeleton variant="block" className="!h-14" />
        <Skeleton variant="block" className="!h-14" />
      </div>
    );
  }

  if (isEditing) {
    return (
      <CollectionForm
        currentDocId={currentDocId}
        fields={fields}
        formData={formData}
        error={saveError}
        isSaving={isSaving}
        onSave={handleSave}
        onCancel={() => {
          setSaveError(null);
          setIsEditing(false);
        }}
        onFieldChange={handleFieldChange}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {loadError && (
        <Callout variant="error" title="Load error">
          {loadError}
        </Callout>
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

          {showDetails && documents.length > 0 && (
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

        {enableSearch && (
          <Input
            label="Search documents"
            hideLabel
            type="search"
            placeholder={`Search ${collectionName}...`}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            leadingIcon={<Search size={15} />}
            containerClassName="flex-1 min-w-[14rem] max-w-sm"
            trailingSlot={
              searchQuery ? (
                <IconButton
                  icon={<X size={14} />}
                  label="Clear search"
                  onClick={() => setSearchQuery("")}
                />
              ) : undefined
            }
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
