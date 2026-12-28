import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { RefreshCw, Save, Trash2, X } from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleBlockType, ArticleType, ProjectType } from "../../data/datatypes";
import {
  Button,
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
  deleteArticleImage,
  fetchArticleForEdit,
  getLocalDateStamp,
  listArticleImages,
  saveArticle,
  uploadArticleImage,
} from "../../lib/adminLib";
import { ensureHeroFirst, isImageLikeBlock } from "../../lib/articleBlocks";
import { getDocumentFromId } from "../../lib/firestoreLib";
import { invalidateQuery } from "../../lib/hooks/useCachedQuery";
import { ArticleStatusBadge } from "../molecules/article-manager/ArticleStatusBadge";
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
  initialProject?: ProjectType;
  action: "create-new" | "edit";
  onDirtyChange?: (dirty: boolean) => void;
  onCancel: () => void;
  /** Called with the persisted `ArticleType` on save, or `null` on delete. */
  onSave: (savedArticle: ArticleType | null) => void;
}

function createEmptyBlock(
  type: ArticleBlockType["type"],
  order: number,
  projectId: string
): ArticleBlockType {
  const base = { order, projectId, border: false };
  switch (type) {
    case "hero":
      return { ...base, type: "hero", url: "", caption: "" };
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

function getDefaultViewMode(): EditorViewMode {
  if (typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches) {
    return "split";
  }
  return "edit";
}

function collectReferencedImageNames(blocks: ArticleBlockType[]): Set<string> {
  const set = new Set<string>();
  for (const b of blocks) {
    if (isImageLikeBlock(b) && typeof b.url === "string" && b.url.trim()) {
      set.add(b.url.trim());
    }
  }
  return set;
}

/**
 * Block-based article editor with safe incrementing client keys, staged Storage uploads
 * with rollback on failed Firestore writes, debounced live preview via `ProjectArticleSheet`,
 * and `Cmd/Ctrl+S` quick save.
 */
export function ArticleEditor({
  projectId,
  initialProject,
  action,
  onDirtyChange,
  onCancel,
  onSave,
}: ArticleEditorProps) {
  const firebaseApp = useFirebaseAppContext();
  const modeTabsId = useId();
  const blockKeyCounterRef = useRef(0);
  const nextKey = useCallback(() => `blk-${++blockKeyCounterRef.current}`, []);

  const [project, setProject] = useState<ProjectType | null>(initialProject ?? null);
  const [entries, setEntries] = useState<EditorBlockEntry[]>([]);
  const [debouncedEntries, setDebouncedEntries] = useState<EditorBlockEntry[]>([]);
  const [createdAt, setCreatedAt] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [publishDate, setPublishDate] = useState<string | undefined>(undefined);
  const [isDirty, setIsDirty] = useState(false);

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [stagedImages, setStagedImages] = useState<Record<string, StagedImageEntry>>(() =>
    Object.create(null)
  );
  const stagedImagesRef = useRef<Record<string, StagedImageEntry>>(stagedImages);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    stagedImagesRef.current = stagedImages;
  }, [stagedImages]);

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{ title: string; message: string } | null>(null);
  const [warningNotice, setWarningNotice] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<EditorViewMode>(getDefaultViewMode);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const revokeAllStagedUrls = useCallback(() => {
    for (const url of createdUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    createdUrlsRef.current.clear();
  }, []);

  // Revoke any un-released object URLs on unmount
  useEffect(() => revokeAllStagedUrls, [revokeAllStagedUrls]);

  // Report dirty state up to AdminDashboard tab guard
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    return () => onDirtyChange?.(false);
  }, [onDirtyChange]);

  // Debounce live preview updates so typing in long articles stays snappy
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedEntries(entries);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [entries]);

  // Auto-fallback from Split View if viewport shrinks below lg breakpoint
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (!event.matches) {
        setViewMode((prev) => (prev === "split" ? "edit" : prev));
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      setLoading(true);
      setLoadFailed(false);
      setErrorBanner(null);
      setWarningNotice(null);

      try {
        const [projDoc, existingArticle] = await Promise.all([
          initialProject
            ? Promise.resolve(null)
            : getDocumentFromId(firebaseApp, "projects", projectId),
          action === "edit" ? fetchArticleForEdit(firebaseApp, projectId) : Promise.resolve(null),
        ]);

        if (!active) return;

        if (!initialProject && projDoc) {
          setProject({ id: projDoc.id, ...projDoc.data } as ProjectType);
        }

        // Load existing images independently so a Storage failure doesn't block article editing
        listArticleImages(firebaseApp, projectId)
          .then((files) => {
            if (active) setExistingImages(files);
          })
          .catch(() => {
            if (active) {
              setWarningNotice("Could not load previously uploaded images from Storage.");
            }
          });

        if (action === "edit") {
          if (!existingArticle) {
            setLoadFailed(true);
            setErrorBanner({
              title: "Could not load article",
              message: "The Firestore article could not be found. Editing is disabled to prevent overwriting.",
            });
            return;
          }
          const loadedBlocks = ensureHeroFirst(
            [...(existingArticle.blocks ?? [])].sort(
              (a, b) => (a.order ?? 0) - (b.order ?? 0)
            )
          );
          const wrapped = loadedBlocks.map((block) => ({
            _key: nextKey(),
            block,
          }));
          setEntries(wrapped);
          setDebouncedEntries(wrapped);
          setCreatedAt(existingArticle.createdAt || "");
          setLastUpdated(existingArticle.lastUpdated || "");
          setIsPublic(Boolean(existingArticle.public));
          setPublishDate(existingArticle.publishDate);
          setIsDirty(false);
        } else {
          setEntries([]);
          setDebouncedEntries([]);
          setCreatedAt(getLocalDateStamp());
          setLastUpdated("");
          setIsPublic(false);
          setPublishDate(undefined);
          setIsDirty(false);
        }
      } catch (err) {
        console.error("Error loading editor data:", err);
        if (active) {
          setLoadFailed(true);
          setErrorBanner({
            title: "Could not load article",
            message: "An error occurred while loading the article workspace. Reload or go back to try again.",
          });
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
  }, [action, firebaseApp, initialProject, nextKey, projectId]);

  const imagePreviewUrls = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = Object.create(null);
    for (const [filename, staged] of Object.entries(stagedImages)) {
      map[filename] = staged.objectUrl;
    }
    return map;
  }, [stagedImages]);

  const pruneUnreferencedStaged = useCallback((nextEntries: EditorBlockEntry[]) => {
    const referenced = collectReferencedImageNames(nextEntries.map((e) => e.block));
    const current = stagedImagesRef.current;
    let changed = false;
    const next: Record<string, StagedImageEntry> = Object.create(null);
    const urlsToRevoke: string[] = [];

    for (const [filename, entry] of Object.entries(current)) {
      if (referenced.has(filename)) {
        next[filename] = entry;
      } else {
        urlsToRevoke.push(entry.objectUrl);
        changed = true;
      }
    }

    if (!changed) return;
    for (const url of urlsToRevoke) {
      URL.revokeObjectURL(url);
      createdUrlsRef.current.delete(url);
    }
    stagedImagesRef.current = next;
    setStagedImages(next);
  }, []);

  const handleStageImage = (file: File): string => {
    const filename = buildArticleImageFilename(file.name);
    const objectUrl = URL.createObjectURL(file);
    createdUrlsRef.current.add(objectUrl);
    const next: Record<string, StagedImageEntry> = Object.create(null);
    Object.assign(next, stagedImagesRef.current);
    next[filename] = { file, objectUrl };
    stagedImagesRef.current = next;
    setStagedImages(next);
    setIsDirty(true);
    return filename;
  };

  const hasHero = useMemo(
    () => entries.some((entry) => entry.block.type === "hero"),
    [entries]
  );

  const handleClearStagedImage = (filename: string) => {
    const trimmed = filename.trim();
    // Only revoke if no other image/hero block still references this staged filename
    const stillUsedElsewhere =
      entries.filter((e) => isImageLikeBlock(e.block) && e.block.url.trim() === trimmed).length > 1;
    if (stillUsedElsewhere) return;

    const current = stagedImagesRef.current;
    if (!Object.hasOwn(current, trimmed)) return;
    const urlToRevoke = current[trimmed].objectUrl;
    URL.revokeObjectURL(urlToRevoke);
    createdUrlsRef.current.delete(urlToRevoke);

    const next: Record<string, StagedImageEntry> = Object.create(null);
    for (const [k, v] of Object.entries(current)) {
      if (k !== trimmed) next[k] = v;
    }
    stagedImagesRef.current = next;
    setStagedImages(next);
  };

  const handleAddHero = () => {
    if (hasHero) return;
    setIsDirty(true);
    const heroEntry: EditorBlockEntry = {
      _key: nextKey(),
      block: createEmptyBlock("hero", 0, projectId),
    };
    setEntries((prev) => [heroEntry, ...prev]);
  };

  const handleAddBlock = (
    type: Exclude<ArticleBlockType["type"], "hero">,
    insertIndex?: number
  ) => {
    setIsDirty(true);
    setEntries((prev) => {
      const minIndex = prev[0]?.block.type === "hero" ? 1 : 0;
      const rawIndex = typeof insertIndex === "number" ? insertIndex : prev.length;
      const targetIndex = Math.min(Math.max(rawIndex, minIndex), prev.length);
      const next = [...prev];
      next.splice(targetIndex, 0, {
        _key: nextKey(),
        block: createEmptyBlock(type, targetIndex, projectId),
      });
      return next.map((entry, idx) => ({
        ...entry,
        block: { ...entry.block, order: idx },
      }));
    });
  };

  const handleUpdateBlock = (index: number, updatedBlock: ArticleBlockType) => {
    const next = entries.map((entry, idx) =>
      idx === index ? { ...entry, block: updatedBlock } : entry
    );
    setIsDirty(true);
    setEntries(next);
    if (isImageLikeBlock(updatedBlock)) {
      pruneUnreferencedStaged(next);
    }
  };

  const handleUpdateBlockBorder = (index: number, border: boolean) => {
    setIsDirty(true);
    setEntries((prev) =>
      prev.map((entry, idx) =>
        idx === index ? { ...entry, block: { ...entry.block, border } } : entry
      )
    );
  };

  const handleDeleteBlock = (index: number) => {
    const next = entries.filter((_, idx) => idx !== index);
    setIsDirty(true);
    setEntries(next);
    pruneUnreferencedStaged(next);
  };

  const handleMoveBlock = (index: number, direction: "up" | "down") => {
    const swapIdx = direction === "up" ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= entries.length) return;
    if (entries[index]?.block.type === "hero" || entries[swapIdx]?.block.type === "hero") {
      return;
    }
    const next = [...entries];
    const temp = next[index];
    next[index] = next[swapIdx];
    next[swapIdx] = temp;
    setIsDirty(true);
    setEntries(next);
  };

  const handleSaveDoc = useCallback(async () => {
    if (loadFailed || saving || deleting) return;
    setSaving(true);
    setErrorBanner(null);

    const uploadedPaths: string[] = [];
    try {
      const orderedBlocks = ensureHeroFirst(entries.map((entry) => entry.block)).map(
        (block, idx) => {
          if (isImageLikeBlock(block)) {
            return { ...block, url: block.url.trim(), order: idx, projectId };
          }
          return { ...block, order: idx, projectId };
        }
      ) as ArticleBlockType[];

      // 1. Upload only staged images still referenced by current image blocks
      const referencedFilenames = collectReferencedImageNames(orderedBlocks);
      const pendingUploads = Object.entries(stagedImages).filter(([filename]) =>
        referencedFilenames.has(filename)
      );

      if (pendingUploads.length > 0) {
        await Promise.all(
          pendingUploads.map(async ([filename, staged]) => {
            const path = await uploadArticleImage(firebaseApp, projectId, staged.file, filename);
            uploadedPaths.push(path);
          })
        );
      }

      // 2. Persist Firestore document conforming to isValidArticle()
      const today = getLocalDateStamp();
      const finalCreatedAt = action === "create-new" ? today : createdAt || today;
      const finalLastUpdated = action === "create-new" ? lastUpdated : today;

      const payload: ArticleType = {
        blocks: orderedBlocks,
        public: isPublic,
        createdAt: finalCreatedAt,
      };
      if (publishDate) payload.publishDate = publishDate;
      if (finalLastUpdated) payload.lastUpdated = finalLastUpdated;

      await saveArticle(firebaseApp, projectId, payload, {
        failIfExists: action === "create-new",
      });
      invalidateQuery(`article:${projectId}`);

      revokeAllStagedUrls();
      setStagedImages(Object.create(null));
      setIsDirty(false);
      onSave(payload);
    } catch (err) {
      console.error("Error saving article:", err);
      // Roll back freshly uploaded Storage files if Firestore write failed
      if (uploadedPaths.length > 0) {
        await Promise.allSettled(
          uploadedPaths.map((path) => deleteArticleImage(firebaseApp, path))
        );
      }
      setErrorBanner({
        title: "Could not save article",
        message: "Failed to save article. Please verify your permissions and try again.",
      });
    } finally {
      setSaving(false);
    }
  }, [
    action,
    createdAt,
    deleting,
    entries,
    firebaseApp,
    isPublic,
    lastUpdated,
    loadFailed,
    onSave,
    projectId,
    publishDate,
    revokeAllStagedUrls,
    saving,
    stagedImages,
  ]);

  // Cmd/Ctrl+S keyboard shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void handleSaveDoc();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSaveDoc]);

  const handleConfirmDelete = async () => {
    if (loadFailed || deleting || saving) return;
    setDeleting(true);
    setErrorBanner(null);
    try {
      await deleteArticle(firebaseApp, projectId);
      invalidateQuery(`article:${projectId}`);
      revokeAllStagedUrls();
      setStagedImages(Object.create(null));
      setIsDirty(false);
      setConfirmDeleteOpen(false);
      onSave(null);
    } catch (err) {
      console.error("Error deleting article:", err);
      setErrorBanner({
        title: "Could not delete article",
        message: "Failed to delete article from Firestore.",
      });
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
    setStagedImages(Object.create(null));
    onCancel();
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscardOpen(false);
    revokeAllStagedUrls();
    setStagedImages(Object.create(null));
    setIsDirty(false);
    onCancel();
  };

  const previewArticle = useMemo<ArticleType>(
    () => ({
      blocks: ensureHeroFirst(debouncedEntries.map((entry) => entry.block)).map(
        (block, idx) => ({ ...block, order: idx })
      ),
      createdAt: createdAt || getLocalDateStamp(),
      publishDate,
      lastUpdated,
      public: isPublic,
    }),
    [createdAt, debouncedEntries, isPublic, lastUpdated, publishDate]
  );

  if (loading) {
    return (
      <div role="status" aria-label="Loading article editor" aria-busy="true" className="flex flex-col gap-4">
        <div className="flex items-center gap-2 ds-font-mono text-xs text-(--ds-ink-muted)">
          <RefreshCw size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          <span>Loading article editor...</span>
        </div>
        <Skeleton variant="block" className="h-16!" />
        <Skeleton variant="block" className="h-64!" />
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
            <ArticleStatusBadge status={isPublic ? "published" : "unpublished"} />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 ds-font-mono text-xs text-(--ds-ink-muted)">
            <span>ID: {projectId}</span>
            <span>Created: {createdAt || "—"}</span>
            {lastUpdated && <span>Updated: {lastUpdated}</span>}
            {publishDate && <span>Published: {publishDate}</span>}
            {isDirty && (
              <span className="text-(--ds-status-warning-text)">• Unsaved changes</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Save size={15} />}
            isLoading={saving}
            disabled={loadFailed || deleting}
            onClick={() => void handleSaveDoc()}
          >
            Save
          </Button>
          {action === "edit" && (
            <IconButton
              icon={<Trash2 size={16} />}
              label="Delete article"
              variant="destructive"
              size="sm"
              disabled={loadFailed || saving || deleting}
              onClick={() => setConfirmDeleteOpen(true)}
            />
          )}
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<X size={15} />}
            disabled={saving || deleting}
            onClick={handleRequestCancel}
          >
            Cancel
          </Button>
        </div>
      </header>

      {errorBanner && (
        <Callout variant="error" title={errorBanner.title}>
          {errorBanner.message}
        </Callout>
      )}

      {warningNotice && (
        <Callout variant="warning" title="Partial load notice">
          {warningNotice}
        </Callout>
      )}

      {!loadFailed && (
        <>
          <Tabs
            items={VIEW_TABS}
            activeId={viewMode}
            onChange={setViewMode}
            ariaLabel="Article editor layout"
            selectionMode="automatic"
            idPrefix={modeTabsId}
          />

          <div
            id={`${modeTabsId}-panel`}
            role="tabpanel"
            aria-labelledby={`${modeTabsId}-tab-${viewMode}`}
            className={`grid w-full gap-6 items-start ${
              viewMode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {(viewMode === "edit" || viewMode === "split") && (
              <ArticleBlocksBuilder
                entries={entries}
                hasHero={hasHero}
                existingImages={existingImages}
                imagePreviewUrls={imagePreviewUrls}
                onAddHero={handleAddHero}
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
                  previewStatus={isPublic ? "published" : "unpublished"}
                  imagePreviewUrls={imagePreviewUrls}
                  emptyBlocksCallout={{
                    title: "No content blocks yet",
                    body: "Add blocks in the editor to see a live archival preview.",
                  }}
                  className="shadow-none! rounded-b-[var(--ds-radius-md)]! border-b!"
                />
              </div>
            )}
          </div>
        </>
      )}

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
