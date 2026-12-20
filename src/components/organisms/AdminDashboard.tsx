import { useCallback, useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router";
import {
  Archive,
  Award,
  BadgeInfo,
  BriefcaseBusiness,
  CircleUserRound,
  FileText,
  FolderOpenDot,
  GraduationCap,
  PocketKnife,
  Star,
} from "lucide-react";
import { FirestoreDocType } from "../../data/datatypes";
import { ConfirmDialog, PaperSheet, TabItem, Tabs } from "../../design/components";
import { compareProjectOrder } from "../../lib/portfolioQueries";
import { ArticleManager } from "./ArticleManager";
import {
  CollectionCategoriesConfig,
  CollectionManager,
  FieldConfig,
} from "./CollectionManager";

export interface CollectionConfig {
  /** Firestore collection name. */
  name: string;
  /** Schema-driven form and summary field configs. */
  fields: FieldConfig[];
  /** Hides the Add New button (e.g. singleton legacy collections). */
  disableAdd?: boolean;
  /** Enables client-side value search input. */
  enableSearch?: boolean;
  /** Enables inline drag-and-drop ordering controls backed by numeric `order`. */
  enableReorder?: boolean;
  /** Optional mutually exclusive category tabs and row move menu. */
  categories?: CollectionCategoriesConfig;
  /** Optional comparator ordering documents to match public site order. */
  sortDocs?: (a: FirestoreDocType, b: FirestoreDocType) => number;
}

export interface AdminTabConfig {
  /** Stable tab ID mirrored into the `?tab=` URL query parameter. */
  id: string;
  /** Visible uppercase tab label. */
  title: string;
  /** Contextual description displayed beneath the portal heading. */
  description: string;
  /** Optional leading icon. */
  icon: TabItem["icon"];
  /** Collection configuration (omitted for the custom `articles` studio). */
  collection?: CollectionConfig;
}

const toFiniteNumber = (val: unknown): number => {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
};

const byNumberFieldDesc = (field: string) => (a: FirestoreDocType, b: FirestoreDocType) =>
  toFiniteNumber(b.data[field]) - toFiniteNumber(a.data[field]);

const byNumberFieldAsc = (field: string) => (a: FirestoreDocType, b: FirestoreDocType) =>
  toFiniteNumber(a.data[field]) - toFiniteNumber(b.data[field]);

const bySkillTypeAndName = (a: FirestoreDocType, b: FirestoreDocType) => {
  const typeCmp = String(a.data.type ?? "").localeCompare(String(b.data.type ?? ""));
  if (typeCmp !== 0) return typeCmp;
  return String(a.data.name ?? "").localeCompare(String(b.data.name ?? ""));
};

const PROJECT_CATEGORIES: CollectionCategoriesConfig = {
  ariaLabel: "Filter projects by display section",
  items: [
    { id: "selected", label: "Selected Work", icon: <Star size={14} /> },
    { id: "projects", label: "Projects", icon: <FolderOpenDot size={14} /> },
    { id: "archive", label: "Archive", icon: <Archive size={14} /> },
  ],
  getCategory: (data) => {
    if (data.archived) return "archive";
    if (data.spotlight) return "selected";
    return "projects";
  },
  getCategoryPatch: (categoryId) => ({
    spotlight: categoryId === "selected",
    archived: categoryId === "archive",
  }),
};

const ADMIN_TABS: AdminTabConfig[] = [
  {
    id: "intro",
    title: "Intro",
    description: "Legacy intro copy retained in Firestore for future versions.",
    icon: <BadgeInfo size={15} />,
    collection: {
      name: "intro",
      disableAdd: true,
      fields: [{ name: "text", label: "Intro Text", type: "textarea" }],
    },
  },
  {
    id: "about",
    title: "About Me",
    description: "Ordered paragraphs displayed on /about.",
    icon: <CircleUserRound size={15} />,
    collection: {
      name: "aboutme",
      sortDocs: byNumberFieldAsc("order"),
      fields: [
        { name: "text", label: "Paragraph", type: "textarea" },
        {
          name: "order",
          label: "Order",
          type: "number",
          required: true,
          hint: "Lower numbers appear first on /about",
        },
      ],
    },
  },
  {
    id: "skills",
    title: "Skills",
    description: "Legacy skills catalog retained in Firestore for future versions.",
    icon: <PocketKnife size={15} />,
    collection: {
      name: "skills",
      enableSearch: true,
      sortDocs: bySkillTypeAndName,
      fields: [
        { name: "name", label: "Skill Name", type: "string" },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: ["tools", "code", "concepts"],
        },
        { name: "level", label: "Level (1-5)", type: "number", required: true },
      ],
    },
  },
  {
    id: "jobs",
    title: "Jobs",
    description: "Career timeline displayed on /experience.",
    icon: <BriefcaseBusiness size={15} />,
    collection: {
      name: "jobs",
      sortDocs: byNumberFieldDesc("order"),
      fields: [
        { name: "title", label: "Job Title", type: "string" },
        { name: "company", label: "Company", type: "string" },
        {
          name: "order",
          label: "Order",
          type: "number",
          required: true,
          hint: "Required by /experience query; higher numbers appear first",
        },
        { name: "isCurrent", label: "Current Role", type: "boolean", required: false },
        { name: "start", label: "Start Date", type: "string" },
        { name: "end", label: "End Date", type: "string", required: false },
        { name: "description", label: "Description", type: "textarea" },
        { name: "detail", label: "Detail", type: "textarea", required: false },
        { name: "skills", label: "Skills", type: "array", required: false },
      ],
    },
  },
  {
    id: "patents",
    title: "Patents",
    description: "Patent filings and grants displayed on /experience.",
    icon: <Award size={15} />,
    collection: {
      name: "patents",
      sortDocs: byNumberFieldDesc("year"),
      fields: [
        { name: "title", label: "Title", type: "string" },
        { name: "status", label: "Status", type: "string" },
        { name: "year", label: "Year", type: "number", required: true },
        { name: "number", label: "Patent Number", type: "string", required: false },
        { name: "url", label: "URL", type: "url", required: false },
        { name: "description", label: "Description", type: "textarea", required: false },
      ],
    },
  },
  {
    id: "education",
    title: "Education",
    description: "Academic credentials displayed on /experience.",
    icon: <GraduationCap size={15} />,
    collection: {
      name: "education",
      sortDocs: byNumberFieldDesc("end"),
      fields: [
        { name: "school", label: "School", type: "string" },
        { name: "degree.short", label: "Degree (Short)", type: "string" },
        { name: "degree.long", label: "Degree (Long)", type: "string" },
        { name: "field", label: "Field of Study", type: "string" },
        { name: "start", label: "Start Year", type: "number", required: true },
        { name: "end", label: "End Year", type: "number", required: true },
      ],
    },
  },
  {
    id: "projects",
    title: "Projects",
    description: "Portfolio entries shown on / and /projects.",
    icon: <FolderOpenDot size={15} />,
    collection: {
      name: "projects",
      enableSearch: true,
      enableReorder: true,
      categories: PROJECT_CATEGORIES,
      sortDocs: (a, b) => compareProjectOrder(a.data, b.data),
      fields: [
        { name: "title", label: "Title", type: "string" },
        { name: "subtitle", label: "Subtitle", type: "string" },
        { name: "publishDate", label: "Publish Date (YYYY-MM-DD)", type: "string" },
        {
          name: "order",
          label: "Order",
          type: "number",
          required: false,
          hint: "Optional sort position (lower numbers appear first; unset projects follow by publish date)",
        },
        { name: "img", label: "Image Path", type: "string", required: false },
        { name: "code", label: "Code URL", type: "url", required: false },
        { name: "video", label: "Video URL", type: "url", required: false },
        {
          name: "spotlight",
          label: "Spotlight",
          type: "boolean",
          required: false,
          hint: "Features this project in Selected Work on / and /projects",
        },
        {
          name: "archived",
          label: "Archived",
          type: "boolean",
          required: false,
          hint: "Moves this project to the Archive tab on /projects",
        },
        { name: "description", label: "Description", type: "textarea" },
        { name: "skills", label: "Skills", type: "array", required: false },
      ],
    },
  },
  {
    id: "articles",
    title: "Articles",
    description: "Draft, edit, preview, and publish project case studies.",
    icon: <FileText size={15} />,
  },
];

const ADMIN_TAB_ITEMS: TabItem[] = ADMIN_TABS.map((tab) => ({
  id: tab.id,
  label: tab.title,
  icon: tab.icon,
}));

const VALID_TAB_IDS = new Set(ADMIN_TABS.map((tab) => tab.id));

/**
 * Full-width editorial Admin Portal workspace rendered inside a bottom-flush `PaperSheet`.
 * Persists the active tab in `?tab=` and guards tab switches & browser unloads when dirty.
 */
export function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabsIdPrefix = useId();

  const paramTab = searchParams.get("tab");
  const activeTabId = paramTab && VALID_TAB_IDS.has(paramTab) ? paramTab : "projects";
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingTabId, setPendingTabId] = useState<string | null>(null);

  const handleDirtyChange = useCallback((dirty: boolean) => {
    setHasUnsavedChanges(dirty);
  }, []);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const applyTabChange = (nextTabId: string) => {
    setHasUnsavedChanges(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", nextTabId);
        return next;
      },
      { replace: true }
    );
  };

  const handleTabChange = (nextTabId: string) => {
    if (nextTabId === activeTabId) return;
    if (hasUnsavedChanges) {
      setPendingTabId(nextTabId);
      return;
    }
    applyTabChange(nextTabId);
  };

  const activeTab = ADMIN_TABS.find((tab) => tab.id === activeTabId) ?? ADMIN_TABS[0];

  return (
    <PaperSheet as="section" aria-labelledby="admin-portal-heading" padding="editorial">
      <div className="w-full flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h1
              id="admin-portal-heading"
              className="ds-font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-(--ds-ink-primary) m-0"
            >
              Admin Portal
            </h1>
            <p className="ds-font-sans text-sm text-(--ds-ink-muted) m-0">
              {activeTab.description}
            </p>
          </div>
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
            {activeTab.collection
              ? `collection // ${activeTab.collection.name}`
              : "studio // articles"}
          </span>
        </header>

        <Tabs
          items={ADMIN_TAB_ITEMS}
          activeId={activeTab.id}
          onChange={handleTabChange}
          ariaLabel="Admin collections and article studio"
          selectionMode="manual"
          idPrefix={tabsIdPrefix}
        />

        <div
          id={`${tabsIdPrefix}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabsIdPrefix}-tab-${activeTab.id}`}
          className="flex flex-col gap-4"
        >
          {activeTab.id === "articles" ? (
            <ArticleManager onDirtyChange={handleDirtyChange} />
          ) : activeTab.collection ? (
            <CollectionManager
              key={activeTab.collection.name}
              collectionName={activeTab.collection.name}
              fields={activeTab.collection.fields}
              disableAdd={activeTab.collection.disableAdd}
              enableSearch={activeTab.collection.enableSearch}
              enableReorder={activeTab.collection.enableReorder}
              categories={activeTab.collection.categories}
              sortDocs={activeTab.collection.sortDocs}
              onDirtyChange={handleDirtyChange}
            />
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingTabId)}
        title="Switch tabs and discard changes?"
        eyebrow="Unsaved Changes"
        description="You have unsaved edits or staged images in the current tab. Switching tabs now will discard them."
        confirmLabel="Discard & Switch"
        destructive
        onConfirm={() => {
          const target = pendingTabId;
          setPendingTabId(null);
          if (target) applyTabChange(target);
        }}
        onCancel={() => setPendingTabId(null)}
      />
    </PaperSheet>
  );
}
