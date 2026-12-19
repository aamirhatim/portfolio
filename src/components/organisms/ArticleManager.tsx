import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookCheck,
  BookDashed,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleType, ProjectType } from "../../data/datatypes";
import {
  Callout,
  ConfirmDialog,
  IconButton,
  Skeleton,
  Table,
} from "../../design/components";
import {
  deleteArticle,
  fetchAllArticles,
  toggleArticlePublish,
} from "../../lib/adminLib";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { invalidateQuery } from "../../lib/hooks/useCachedQuery";
import { SearchInput } from "../molecules/SearchInput";
import {
  ArticleStatus,
  ArticleStatusBadge,
} from "../molecules/article-manager/ArticleStatusBadge";
import { ArticleEditor } from "./ArticleEditor";

export interface ArticleManagerProps {
  /** Reports whether the open `ArticleEditor` has unsaved changes to parent tab guards. */
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * Lists all portfolio projects alongside their Firestore article status,
 * hosting publish/unpublish lifecycle controls directly in the table actions
 * with row-level loading states (no full-table flicker).
 */
export function ArticleManager({ onDirtyChange }: ArticleManagerProps) {
  const firebaseApp = useFirebaseAppContext();
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [articlesMap, setArticlesMap] = useState<Record<string, ArticleType>>({});
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ title: string; message: string } | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const noticeTimerRef = useRef<number | undefined>(undefined);

  const [activeEditor, setActiveEditor] = useState<{
    projectId: string;
    initialProject?: ProjectType;
    action: "create-new" | "edit";
  } | null>(null);

  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const triggerRefresh = useCallback(() => {
    setLoading(true);
    setActionError(null);
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const [projectDocs, nextArticles] = await Promise.all([
          getDocumentsFromCollection(firebaseApp, "projects"),
          fetchAllArticles(firebaseApp),
        ]);

        if (!active) return;

        const parsedProjects = projectDocs
          .map((doc) => ({ id: doc.id, ...doc.data }) as ProjectType)
          .sort((a, b) =>
            String(b.publishDate ?? "").localeCompare(String(a.publishDate ?? ""))
          );
        setProjects(parsedProjects);
        setArticlesMap(nextArticles);
        setActionError(null);
      } catch (err) {
        console.error("Error fetching article management data:", err);
        if (active) {
          setActionError({
            title: "Could not load articles",
            message: "Failed to load articles. Please check your connection or permissions.",
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [firebaseApp, refreshTrigger]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((proj) => {
      const title = typeof proj.title === "string" ? proj.title.toLowerCase() : "";
      return title.includes(query) || proj.id.toLowerCase().includes(query);
    });
  }, [projects, searchQuery]);

  const handlePublishToggle = useCallback(
    async (projectId: string, projectTitle: string) => {
      const art = articlesMap[projectId];
      if (!art || togglingId) return;

      setTogglingId(projectId);
      setActionError(null);
      try {
        const updated = await toggleArticlePublish(firebaseApp, projectId, art);
        invalidateQuery(`article:${projectId}`);
        setArticlesMap((prev) => ({ ...prev, [projectId]: updated }));
        showNotice(
          updated.public
            ? `Published "${projectTitle}".`
            : `Unpublished "${projectTitle}".`
        );
      } catch (err) {
        console.error("Error toggling publish status:", err);
        setActionError({
          title: "Could not update publish status",
          message: "Failed to update publish status. Check your network or Firestore rules.",
        });
      } finally {
        setTogglingId(null);
      }
    },
    [articlesMap, firebaseApp, showNotice, togglingId]
  );

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteArticle(firebaseApp, pendingDelete.id);
      invalidateQuery(`article:${pendingDelete.id}`);
      const deletedId = pendingDelete.id;
      const deletedTitle = pendingDelete.title;
      setArticlesMap((prev) => {
        const next = { ...prev };
        delete next[deletedId];
        return next;
      });
      setPendingDelete(null);
      showNotice(`Deleted article for "${deletedTitle}".`);
    } catch (err) {
      console.error("Error deleting article:", err);
      setActionError({
        title: "Could not delete article",
        message: "Failed to delete article. Check database security rules.",
      });
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const rows = useMemo(
    () =>
      filteredProjects.map((proj) => {
        const title = typeof proj.title === "string" && proj.title.trim() ? proj.title : proj.id;
        const art = articlesMap[proj.id];
        const status: ArticleStatus = !art ? "none" : art.public ? "published" : "unpublished";
        const hasArticle = status === "published" || status === "unpublished";
        const isRowBusy = togglingId === proj.id;

        return {
          project: (
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="ds-font-serif text-sm font-semibold text-(--ds-ink-primary)">
                {title}
              </span>
              <span className="ds-font-mono text-[11px] text-(--ds-ink-muted)">
                {proj.id}
              </span>
            </div>
          ),
          status: <ArticleStatusBadge status={status} />,
          publishDate: art?.publishDate || "—",
          lastUpdated: art?.lastUpdated || "—",
          actions: (
            <div className="flex items-center justify-end gap-1">
              {hasArticle ? (
                <>
                  <IconButton
                    icon={art?.public ? <BookDashed size={15} /> : <BookCheck size={15} />}
                    label={
                      art?.public
                        ? `Unpublish article for ${title}`
                        : `Publish article for ${title}`
                    }
                    variant="ghost"
                    isLoading={isRowBusy}
                    disabled={Boolean(togglingId && !isRowBusy)}
                    className={
                      art?.public
                        ? "text-(--ds-status-success-text) hover:bg-(--ds-status-success-soft)!"
                        : "text-(--ds-status-warning-text) hover:bg-(--ds-status-warning-soft)!"
                    }
                    onClick={() => handlePublishToggle(proj.id, title)}
                  />
                  <IconButton
                    icon={<Pencil size={15} />}
                    label={`Edit article for ${title}`}
                    disabled={isRowBusy}
                    onClick={() =>
                      setActiveEditor({
                        projectId: proj.id,
                        initialProject: proj,
                        action: "edit",
                      })
                    }
                  />
                  <IconButton
                    icon={<Trash2 size={15} />}
                    label={`Delete article for ${title}`}
                    disabled={isRowBusy}
                    className="text-(--ds-ink-muted) hover:bg-(--ds-status-error-soft)! hover:text-(--ds-status-error-text)!"
                    onClick={() => setPendingDelete({ id: proj.id, title })}
                  />
                </>
              ) : (
                <IconButton
                  icon={<Plus size={15} />}
                  label={`Create article for ${title}`}
                  onClick={() =>
                    setActiveEditor({
                      projectId: proj.id,
                      initialProject: proj,
                      action: "create-new",
                    })
                  }
                />
              )}
            </div>
          ),
        };
      }),
    [articlesMap, filteredProjects, handlePublishToggle, togglingId]
  );

  if (activeEditor) {
    return (
      <ArticleEditor
        projectId={activeEditor.projectId}
        initialProject={activeEditor.initialProject}
        action={activeEditor.action}
        onDirtyChange={onDirtyChange}
        onCancel={() => {
          onDirtyChange?.(false);
          setActiveEditor(null);
        }}
        onSave={(savedArticle) => {
          onDirtyChange?.(false);
          if (savedArticle === null) {
            setArticlesMap((prev) => {
              const next = { ...prev };
              delete next[activeEditor.projectId];
              return next;
            });
            showNotice("Article deleted.");
          } else {
            setArticlesMap((prev) => ({
              ...prev,
              [activeEditor.projectId]: savedArticle,
            }));
            showNotice("Article saved.");
          }
          setActiveEditor(null);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div role="status" aria-label="Loading articles" aria-busy="true" className="flex flex-col gap-3">
        <Skeleton variant="block" className="h-10! w-48!" />
        <Skeleton variant="block" className="h-48!" />
      </div>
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
        <div className="flex items-center gap-2">
          <IconButton
            icon={<RefreshCw size={15} />}
            label="Refresh articles"
            variant="secondary"
            onClick={triggerRefresh}
          />
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.1em] text-(--ds-ink-muted) ml-1 hidden sm:inline">
            {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}
          </span>
        </div>

        <SearchInput
          label="Filter projects"
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Filter by project title or ID..."
          clearLabel="Clear filter"
        />
      </div>

      {rows.length > 0 ? (
        <Table
          caption="Project articles and publishing status"
          hideCaption
          columns={[
            { key: "project", header: "Project" },
            { key: "status", header: "Status" },
            { key: "publishDate", header: "Published", mono: true },
            { key: "lastUpdated", header: "Updated", mono: true },
            { key: "actions", header: "Actions", align: "right" },
          ]}
          rows={rows}
        />
      ) : (
        <div className="rounded-[var(--ds-radius-sm)] border border-dashed border-(--ds-border-strong) p-8 text-center ds-font-sans text-sm text-(--ds-ink-muted)">
          {searchQuery.trim()
            ? `No projects match "${searchQuery.trim()}".`
            : 'No projects found in Firestore. Add projects under the "Projects" tab first.'}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete article?"
        eyebrow="Articles"
        description={
          <>
            Permanently delete the Firestore article for{" "}
            <strong>{pendingDelete?.title}</strong>? This action cannot be undone.
          </>
        }
        confirmLabel="Delete Article"
        destructive
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
