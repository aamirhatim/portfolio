import { useId, useState } from "react";
import {
  Award,
  BadgeInfo,
  BriefcaseBusiness,
  CircleUserRound,
  FileText,
  FolderOpenDot,
  GraduationCap,
  PocketKnife,
} from "lucide-react";
import { FirestoreDocType } from "../../data/datatypes";
import { PaperSheet, TabItem, Tabs } from "../../design/components";
import { ArticleManager } from "./ArticleManager";
import { CollectionManager, FieldConfig } from "./CollectionManager";

export interface CollectionConfig {
  name: string;
  fields: FieldConfig[];
  disableAdd?: boolean;
  enableSearch?: boolean;
  sortDocs?: (a: FirestoreDocType, b: FirestoreDocType) => number;
}

export interface AdminTabConfig {
  id: string;
  title: string;
  description: string;
  icon: TabItem["icon"];
  collection?: CollectionConfig;
}

const byNumberFieldDesc = (field: string) => (a: FirestoreDocType, b: FirestoreDocType) =>
  Number(b.data[field] ?? 0) - Number(a.data[field] ?? 0);

const byNumberFieldAsc = (field: string) => (a: FirestoreDocType, b: FirestoreDocType) =>
  Number(a.data[field] ?? 0) - Number(b.data[field] ?? 0);

const byStringFieldDesc = (field: string) => (a: FirestoreDocType, b: FirestoreDocType) =>
  String(b.data[field] ?? "").localeCompare(String(a.data[field] ?? ""));

const bySkillTypeAndName = (a: FirestoreDocType, b: FirestoreDocType) => {
  const typeCmp = String(a.data.type ?? "").localeCompare(String(b.data.type ?? ""));
  if (typeCmp !== 0) return typeCmp;
  return String(a.data.name ?? "").localeCompare(String(b.data.name ?? ""));
};

const ADMIN_TABS: AdminTabConfig[] = [
  {
    id: "intro",
    title: "Intro",
    description: "Legacy intro copy stored in Firestore.",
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
        { name: "order", label: "Order", type: "number", hint: "Lower numbers appear first on /about" },
      ],
    },
  },
  {
    id: "skills",
    title: "Skills",
    description: "Legacy skills catalog stored in Firestore.",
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
        { name: "level", label: "Level (1-5)", type: "number" },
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
        { name: "year", label: "Year", type: "number" },
        { name: "number", label: "Patent Number", type: "string", required: false },
        { name: "url", label: "URL", type: "string", required: false },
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
        { name: "start", label: "Start Year", type: "number" },
        { name: "end", label: "End Year", type: "number" },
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
      sortDocs: byStringFieldDesc("publishDate"),
      fields: [
        { name: "title", label: "Title", type: "string" },
        { name: "subtitle", label: "Subtitle", type: "string" },
        { name: "publishDate", label: "Publish Date (YYYY-MM-DD)", type: "string" },
        { name: "img", label: "Image Path", type: "string", required: false },
        { name: "code", label: "Code URL", type: "string", required: false },
        { name: "video", label: "Video URL", type: "string", required: false },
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

/**
 * Full-width editorial Admin Portal workspace rendered inside a bottom-flush PaperSheet.
 */
export function AdminDashboard() {
  const [activeTabId, setActiveTabId] = useState<string>("projects");
  const tabsIdPrefix = useId();

  const tabItems: TabItem[] = ADMIN_TABS.map((tab) => ({
    id: tab.id,
    label: tab.title,
    icon: tab.icon,
  }));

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
            {activeTab.collection ? `collection // ${activeTab.collection.name}` : "studio // articles"}
          </span>
        </header>

        <Tabs
          items={tabItems}
          activeId={activeTab.id}
          onChange={setActiveTabId}
          ariaLabel="Admin collections and article studio"
          selectionMode="manual"
          idPrefix={tabsIdPrefix}
        />

        <div
          role="tabpanel"
          aria-labelledby={`${tabsIdPrefix}-tab-${activeTab.id}`}
          className="flex flex-col gap-4"
        >
          {activeTab.id === "articles" ? (
            <ArticleManager />
          ) : activeTab.collection ? (
            <CollectionManager
              key={activeTab.collection.name}
              collectionName={activeTab.collection.name}
              fields={activeTab.collection.fields}
              disableAdd={activeTab.collection.disableAdd}
              enableSearch={activeTab.collection.enableSearch}
              sortDocs={activeTab.collection.sortDocs}
            />
          ) : null}
        </div>
      </div>
    </PaperSheet>
  );
}
