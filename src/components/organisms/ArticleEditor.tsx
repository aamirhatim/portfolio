import { useEffect, useId, useMemo, useRef, useState } from "react";
import { RefreshCw, Save, Trash2, X } from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleBlockType, ArticleType, ProjectType } from "../../data/datatypes";
import {
  Badge,
  Callout,
  ConfirmDialog,
  Divider,
  IconButton,
  Skeleton,
  TabItem,
  Tabs,
} from "../../design/components";
import {
  buildArticleImageFilename,
  deleteArticle,
  fetchArticleForEdit,
  listArticleImages,
  saveArticle,
  uploadArticleImage,
} from "../../lib/adminLib";
import { getDocumentFromId } from "../../lib/firestoreLib";
import { invalidateQuery } from "../../lib/hooks/useCachedQuery";
import {
  ArticleBlocksBuilder,
  EditorBlockEntry,
} from "../molecules/editor-fields/ArticleBlocksBuilder";
import { ProjectArticleSheet } from "./ProjectArticleSheet";

type EditorViewMode = "edit" | "preview" | "split";

const VIEW_TABS: TabItem<EditorViewMode>[] = [
  { id: "edit", label: "Editor" },
  { id: "preview", label: "Live Preview" },
  { id: "split", label: "Split View", hiddenClassName: "hidden lg:inline-flex" },
];

interface StagedImageEntry {
  file: File;
  objectUrl: string;
}

export interface ArticleEditorProps {
  projectId: string;
  action: "create-new" | "edit";
  onCancel: () => void;
  onSave: () => void;
}

function wrapBlocks(blocks: ArticleBlockType[]): EditorBlockEntry[] {
  return blocks.map((block) => ({
    _key: crypto.randomUUID(),
    block,
  }));
}

function createEmptyBlock(
  type: ArticleBlockType["type"],
  order: number,
  projectId: string
): ArticleBlockType {
  const base = { order, projectId, border: false };
  switch (type) {
    case "paragraph":
      return { ...base, type: "paragraph", content: "" };
    case "title":
      return { ...base, type: "title", content: "", level: 0 };
    case "image":
      return { ...base, type: "image", url: "", caption: "", size: "lg" };
    case "code":
      return { ...base, type: "code", language: "typescript", content: "" };
    case "list":
      return { ...base, type: "list", ordered: false, title: "", items: [""] };
    case "formula":
      return { ...base, type: "formula", content: "" };
    case "table":
      return {
        ...base,
        type: "table",
        headers: ["Header 1", "Header 2"],
        content: [{ cells: ["", ""] }],
      };
  }
}

/**
 * Block-based article editor with staged Storage image uploads and live preview
 * powered directly by the recycled `ProjectArticleSheet` organism.
 */
export function ArticleEditor({ projectId, action, onCancel, onSave }: ArticleEditorProps) {
  const firebaseApp = useFirebaseAppContext();
  const modeTabsId = useId();

  const [project, setProject] = useState<ProjectType | null>(null);
  const [entries, setEntries] = useState<EditorBlockEntry[]>([]);
  const [initialSnapshot, setInitialSnapshot] = useState<string>("[]");
  const [createdAt, setCreatedAt] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [publishDate, setPublishDate] = useState<string | undefined>(undefined);

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [stagedImages, setStagedImages] = useState<Record<string, StagedImageEntry>>({});
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<EditorViewMode>("split");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  // Revoke any un-released object URLs on unmount
  useEffect(() => {
    const createdUrls = createdUrlsRef.current;
    return () => {
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
      createdUrls.clear();
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [projDoc, uploadedFiles, existingArticle] = await Promise.all([
          getDocumentFromId(firebaseApp, "projects", projectId),
          listArticleImages(firebaseApp, projectId),
          action === "edit" ? fetchArticleForEdit(firebaseApp, projectId) : Promise.resolve(null),
        ]);

        if (!active) return;

        if (projDoc) {
          setProject({ id: projDoc.id, ...projDoc.data } as ProjectType);
        }
        setExistingImages(uploadedFiles);

        if (action === "edit") {
          if (existingArticle) {
            const loadedBlocks = existingArticle.blocks ?? [];
            setEntries(wrapBlocks(loadedBlocks));
            setInitialSnapshot(JSON.stringify(loadedBlocks));
            setCreatedAt(existingArticle.createdAt || "");
            setLastUpdated(existingArticle.lastUpdated || "");
            setIsPublic(Boolean(existingArticle.public));
            setPublishDate(existingArticle.publishDate);
          } else {
            setError("Could not find the Firestore article to edit.");
          }
        } else {
          setEntries([]);
          setInitialSnapshot("[]");
          setCreatedAt(new Date().toISOString().split("T")[0]);
          setLastUpdated("");
          setIsPublic(false);
          setPublishDate(undefined);
        }
      } catch (err) {
        console.error("Error loading editor data:", err);
        if (active) {
          setError("An error occurred while loading the article workspace.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInitialData();
    return () => {
      active = false;
    };
  }, [action, firebaseApp, projectId]);

  const blocks = useMemo(() => entries.map((entry) => entry.block), [entries]);

  const imagePreviewUrls = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const [filename, staged] of Object.entries(stagedImages)) {
      map[filename] = staged.objectUrl;
    }
    return map;
  }, [stagedImages]);

  const isDirty = useMemo(() => {
    if (Object.keys(stagedImages).length > 0) return true;
    return JSON.stringify(blocks) !== initialSnapshot;
  }, [blocks, initialSnapshot, stagedImages]);

  const revokeAllStagedUrls = () => {
    for (const url of createdUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    createdUrlsRef.current.clear();
  };

  const handleStageImage = (file: File): string => {
    const filename = buildArticleImageFilename(file.name);
    const objectUrl = URL.createObjectURL(file);
    createdUrlsRef.current.add(objectUrl);
    setStagedImages((prev) => ({
      ...prev,
      [filename]: { file, objectUrl },
    }));
    return filename;
  };

  const handleClearStagedImage = (filename: string) => {
    setStagedImages((prev) => {
      const target = prev[filename];
      if (!target) return prev;
      URL.revokeObjectURL(target.objectUrl);
      createdUrlsRef.current.delete(target.objectUrl);
      const next = { ...prev };
      delete next[filename];
      return next;
    });
  };

  const handleAddBlock = (type: ArticleBlockType["type"]) => {
    setEntries((prev) => [
      ...prev,
      {
        _key: crypto.randomUUID(),
        block: createEmptyBlock(type, prev.length, projectId),
      },
    ]);
  };

  const handleUpdateBlock = (index: number, updatedBlock: ArticleBlockType) => {
    setEntries((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, block: updatedBlock } : entry))
    );
  };

  const handleUpdateBlockBorder = (index: number, border: boolean) => {
    setEntries((prev) =>
      prev.map((entry, idx) =>
        idx === index ? { ...entry, block: { ...entry.block, border } } : entry
      )
    );
  };

  const handleDeleteBlock = (index: number) => {
    setEntries((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMoveBlock = (index: number, direction: "up" | "down") => {
    setEntries((prev) => {
      const swapIdx = direction === "up" ? index - 1 : index + 1;
      if (swapIdx < 0 || swapIdx >= prev.length) return prev;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[swapIdx];
      next[swapIdx] = temp;
      return next;
    });
  };

  const handleSaveDoc = async () => {
    setSaving(true);
    setError(null);
    try {
      const orderedBlocks = entries.map((entry, idx) => ({
        ...entry.block,
        order: idx,
        projectId,
      })) as ArticleBlockType[];

      // 1. Upload only staged images still referenced by current image blocks
      const referencedFilenames = new Set(
        orderedBlocks
          .filter((b): b is Extract<ArticleBlockType, { type: "image" }> => b.type === "image")
          .map((b) => b.url.trim())
          .filter(Boolean)
      );

      const pendingUploads = Object.entries(stagedImages).filter(([filename]) =>
        referencedFilenames.has(filename)
      );

      if (pendingUploads.length > 0) {
        await Promise.all(
          pendingUploads.map(([filename, staged]) =>
            uploadArticleImage(firebaseApp, projectId, staged.file, filename)
          )
        );
      }

      // 2. Persist Firestore document conforming to isValidArticle()
      const today = new Date().toISOString().split("T")[0];
      const finalCreatedAt = action === "create-new" ? today : createdAt || today;
      const finalLastUpdated = action === "create-new" ? lastUpdated : today;

      const payload: ArticleType = {
        blocks: orderedBlocks,
        public: isPublic,
        createdAt: finalCreatedAt,
      };
      if (publishDate) payload.publishDate = publishDate;
      if (finalLastUpdated) payload.lastUpdated = finalLastUpdated;

      await saveArticle(firebaseApp, projectId, payload);
      invalidateQuery(`article:${projectId}`);

      revokeAllStagedUrls();
      setStagedImages({});
      onSave();
    } catch (err) {
      console.error("Error saving article:", err);
      const message =
        err instanceof Error
          ? err.message
          : "Failed to save article. Please check your permissions and try again.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteArticle(firebaseApp, projectId);
      invalidateQuery(`article:${projectId}`);
      revokeAllStagedUrls();
      setStagedImages({});
      setConfirmDeleteOpen(false);
      onSave();
    } catch (err) {
      console.error("Error deleting article:", err);
      setError("Failed to delete article from Firestore.");
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleRequestCancel = () => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    revokeAllStagedUrls();
    setStagedImages({});
    onCancel();
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscardOpen(false);
    revokeAllStagedUrls();
    setStagedImages({});
    onCancel();
  };

  const previewArticle = useMemo<ArticleType>(
    () => ({
      blocks: entries.map((entry, idx) => ({ ...entry.block, order: idx })),
      createdAt: createdAt || new Date().toISOString().split("T")[0],
      publishDate,
      lastUpdated,
      public: isPublic,
    }),
    [createdAt, entries, isPublic, lastUpdated, publishDate]
  );

  if (loading) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        <div className="flex items-center gap-2 ds-font-mono text-xs text-(--ds-ink-muted)">
          <RefreshCw size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          <span>Loading article editor...</span>
        </div>
        <Skeleton variant="block" className="!h-16" />
        <Skeleton variant="block" className="!h-64" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Header & Global Controls */}
      <header className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-(--ds-border-subtle)">
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="ds-font-serif text-2xl font-semibold tracking-tight text-(--ds-ink-primary) m-0">
              {action === "edit" ? "Edit Article" : "Create Article"}:{" "}
              <span className="text-(--ds-accent-text)">{project?.title || projectId}</span>
            </h3>
            <Badge variant={isPublic ? "success" : "warning"} size="sm" dot>
              {isPublic ? "Public" : "Draft"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 ds-font-mono text-xs text-(--ds-ink-muted)">
            <span>ID: {projectId}</span>
            <span>Created: {createdAt || "—"}</span>
            {lastUpdated && <span>Updated: {lastUpdated}</span>}
            {publishDate && <span>Published: {publishDate}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <IconButton
            icon={<Save size={16} />}
            label="Save article"
            variant="primary"
            size="md"
            isLoading={saving}
            disabled={deleting}
            onClick={handleSaveDoc}
          />
          {action === "edit" && (
            <IconButton
              icon={<Trash2 size={16} />}
              label="Delete article"
              variant="destructive"
              size="md"
              disabled={saving || deleting}
              onClick={() => setConfirmDeleteOpen(true)}
            />
          )}
          <IconButton
            icon={<X size={16} />}
            label="Cancel editing"
            variant="secondary"
            size="md"
            disabled={saving || deleting}
            onClick={handleRequestCancel}
          />
        </div>
      </header>

      {error && (
        <Callout variant="error" title="Article save error">
          {error}
        </Callout>
      )}

      <Tabs
        items={VIEW_TABS}
        activeId={viewMode}
        onChange={setViewMode}
        ariaLabel="Article editor layout"
        selectionMode="automatic"
        idPrefix={modeTabsId}
      />

      <div
        role="tabpanel"
        aria-labelledby={`${modeTabsId}-tab-${viewMode}`}
        className={`grid w-full gap-6 items-start ${
          viewMode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {(viewMode === "edit" || viewMode === "split") && (
          <ArticleBlocksBuilder
            entries={entries}
            existingImages={existingImages}
            imagePreviewUrls={imagePreviewUrls}
            onAddBlock={handleAddBlock}
            onUpdateBlock={handleUpdateBlock}
            onDeleteBlock={handleDeleteBlock}
            onMoveBlock={handleMoveBlock}
            onUpdateBlockBorder={handleUpdateBlockBorder}
            onStageImage={handleStageImage}
            onClearStagedImage={handleClearStagedImage}
          />
        )}

        {(viewMode === "preview" || viewMode === "split") && (
          <div className="min-w-0 flex flex-col gap-3">
            <Divider variant="hairline" label="Live Preview" />
            <ProjectArticleSheet
              project={project}
              article={previewArticle}
              headingAs="h2"
              titleId="article-preview-title"
              grain="off"
              imagePreviewUrls={imagePreviewUrls}
              emptyBlocksCallout={{
                title: "No content blocks yet",
                body: "Add blocks in the editor to see a live archival preview.",
              }}
              className="!shadow-none !rounded-b-[var(--ds-radius-md)] !border-b"
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete article?"
        eyebrow={projectId}
        description={
          <>
            Permanently remove the article for{" "}
            <strong>{project?.title || projectId}</strong> from Firestore? This cannot be undone.
          </>
        }
        confirmLabel="Delete Article"
        destructive
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard unsaved changes?"
        eyebrow={projectId}
        description="You have unsaved block edits or staged images. Leaving now will discard them without modifying Firestore or Storage."
        confirmLabel="Discard"
        destructive
        onConfirm={handleConfirmDiscard}
        onCancel={() => setConfirmDiscardOpen(false)}
      />
    </div>
  );
}
