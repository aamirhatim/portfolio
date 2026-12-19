import { useEffect, useMemo, useState } from "react";
import {
  BookCheck,
  BookDashed,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleType, ProjectType } from "../../data/datatypes";
import {
  Callout,
  ConfirmDialog,
  IconButton,
  Input,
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
import {
  ArticleStatus,
  ArticleStatusBadge,
} from "../molecules/article-manager/ArticleStatusBadge";
import { ArticleEditor } from "./ArticleEditor";

/**
 * Lists all portfolio projects alongside their Firestore article status,
 * hosting publish/unpublish lifecycle controls directly in the table actions.
 */
export function ArticleManager() {
  const firebaseApp = useFirebaseAppContext();
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [articlesMap, setArticlesMap] = useState<Record<string, ArticleType>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [activeEditor, setActiveEditor] = useState<{
    projectId: string;
    action: "create-new" | "edit";
  } | null>(null);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const triggerRefresh = () => {
    setLoading(true);
    setError(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const [projectDocs, nextArticles] = await Promise.all([
          getDocumentsFromCollection(firebaseApp, "projects"),
          fetchAllArticles(firebaseApp),
        ]);

        if (!active) return;

        if (projectDocs) {
          const parsedProjects = projectDocs.map((doc) => ({
            id: doc.id,
            ...doc.data,
          })) as ProjectType[];
          parsedProjects.sort((a, b) =>
            (b.publishDate ?? "").localeCompare(a.publishDate ?? "")
          );
          setProjects(parsedProjects);
        }

        setArticlesMap(nextArticles);
      } catch (err) {
        console.error("Error fetching article management data:", err);
        if (active) {
          setError("Failed to load articles. Please check your connection or permissions.");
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
    return projects.filter(
      (proj) =>
        proj.title.toLowerCase().includes(query) || proj.id.toLowerCase().includes(query)
    );
  }, [projects, searchQuery]);

  const getArticleStatus = (projectId: string): ArticleStatus => {
    const art = articlesMap[projectId];
    if (!art) return "none";
    return art.public ? "published" : "unpublished";
  };

  const handlePublishToggle = async (projectId: string) => {
    const art = articlesMap[projectId];
    if (!art) return;

    setLoading(true);
    setError(null);
    try {
      await toggleArticlePublish(firebaseApp, projectId, art);
      invalidateQuery(`article:${projectId}`);
      triggerRefresh();
    } catch (err) {
      console.error("Error toggling publish status:", err);
      setError("Failed to update publish status. Check network or Firestore rules.");
      setLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteArticle(firebaseApp, pendingDeleteId);
      invalidateQuery(`article:${pendingDeleteId}`);
      setPendingDeleteId(null);
      triggerRefresh();
    } catch (err) {
      console.error("Error deleting article:", err);
      setError("Failed to delete article. Check database security rules.");
      setPendingDeleteId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (activeEditor) {
    return (
      <ArticleEditor
        projectId={activeEditor.projectId}
        action={activeEditor.action}
        onCancel={() => setActiveEditor(null)}
        onSave={() => {
          setActiveEditor(null);
          triggerRefresh();
        }}
      />
    );
  }

  if (loading) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3">
        <Skeleton variant="block" className="!h-10 !w-48" />
        <Skeleton variant="block" className="!h-48" />
      </div>
    );
  }

  const rows = filteredProjects.map((proj) => {
    const status = getArticleStatus(proj.id);
    const art = articlesMap[proj.id];
    const hasArticle = status === "published" || status === "unpublished";

    return {
      project: (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="ds-font-serif text-sm font-semibold text-(--ds-ink-primary)">
            {proj.title}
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
                    ? `Unpublish article for ${proj.title}`
                    : `Publish article for ${proj.title}`
                }
                variant="ghost"
                className={
                  art?.public
                    ? "text-(--ds-status-success-text) hover:!bg-(--ds-status-success-soft)"
                    : "text-(--ds-status-warning-text) hover:!bg-(--ds-status-warning-soft)"
                }
                onClick={() => handlePublishToggle(proj.id)}
              />
              <IconButton
                icon={<Pencil size={15} />}
                label={`Edit article for ${proj.title}`}
                onClick={() => setActiveEditor({ projectId: proj.id, action: "edit" })}
              />
              <IconButton
                icon={<Trash2 size={15} />}
                label={`Delete article for ${proj.title}`}
                className="hover:!bg-(--ds-status-error-soft) hover:!text-(--ds-status-error-text)"
                onClick={() => setPendingDeleteId(proj.id)}
              />
            </>
          ) : (
            <IconButton
              icon={<Plus size={15} />}
              label={`Create article for ${proj.title}`}
              onClick={() =>
                setActiveEditor({ projectId: proj.id, action: "create-new" })
              }
            />
          )}
        </div>
      ),
    };
  });

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <Callout variant="error" title="Article load error">
          {error}
        </Callout>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <IconButton
          icon={<RefreshCw size={15} />}
          label="Refresh articles"
          variant="secondary"
          onClick={triggerRefresh}
        />

        <Input
          label="Filter projects"
          hideLabel
          type="search"
          placeholder="Filter by project title or ID..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          leadingIcon={<Search size={15} />}
          containerClassName="flex-1 min-w-[14rem] max-w-sm"
          trailingSlot={
            searchQuery ? (
              <IconButton
                icon={<X size={14} />}
                label="Clear filter"
                onClick={() => setSearchQuery("")}
              />
            ) : undefined
          }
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
        open={Boolean(pendingDeleteId)}
        title="Delete article?"
        eyebrow="Articles"
        description={
          <>
            Permanently delete the Firestore article for{" "}
            <strong className="ds-font-mono">{pendingDeleteId}</strong>? This action cannot be
            undone.
          </>
        }
        confirmLabel="Delete Article"
        destructive
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
