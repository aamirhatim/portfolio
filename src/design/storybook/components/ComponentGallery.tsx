import { useState } from "react";
import {
  ArrowRight,
  Check,
  Download,
  FileText,
  FolderOpenDot,
  Mail,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  ActionLink,
  Badge,
  Button,
  Callout,
  Checkbox,
  ConfirmDialog,
  Dialog,
  Divider,
  IconButton,
  ImageSkeleton,
  InlineCode,
  Input,
  ProjectHighlightEntry,
  ProjectHighlightList,
  Select,
  Skeleton,
  Switch,
  TabItem,
  Table,
  Tabs,
  Textarea,
} from "../../components";
import { CodeBlock } from "../../components/atoms/CodeBlock";
import { SpecimenSection } from "./SpecimenSection";
import { DualThemeFrame, ThemePreviewMode } from "./DualThemeFrame";

export interface ComponentGalleryProps {
  themeMode: ThemePreviewMode;
}

const SAMPLE_SNIPPET = `import { Badge, Button, PaperSheet } from "@/design/components";

// Editorial archival sheet specimen
export function FeaturedBanner() {
  return (
    <PaperSheet>
      <Badge variant="accent" dot>Published</Badge>
      <Button variant="primary">Read Case Study</Button>
    </PaperSheet>
  );
}`;

const SAMPLE_HIGHLIGHTS: ProjectHighlightEntry[] = [
  {
    id: "ledger-engine",
    title: "Distributed Ledger Engine",
    subtitle: "Fault-tolerant consensus pipeline with deterministic replay",
    href: "#specimens",
  },
  {
    id: "editorial-ds",
    title: "Archival E-Ink Design System",
    subtitle: "Dual-theme token architecture and SVG distressed paper grain",
    href: "#specimens",
  },
  {
    id: "realtime-telemetry",
    title: "Zero-Allocation Telemetry Probe",
    subtitle: "Sub-millisecond eBPF packet tracing for Kubernetes clusters",
    href: "#specimens",
  },
  {
    id: "compiler-sandbox",
    title: "WASM Shader Workbench",
    subtitle: "Browser-native compute graph for interactive raymarching",
    href: "#specimens",
  },
];

function TabsConfirmSpecimen() {
  const [paperTab, setPaperTab] = useState("projects");
  const [accentTab, setAccentTab] = useState("selected");
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
          Tabs &amp; Confirm Dialog
        </h3>
        <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
          Tabs.tsx · ConfirmDialog.tsx
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-4">
          <Tabs
            ariaLabel="Paper surface tabs specimen"
            surface="paper"
            activeId={paperTab}
            onChange={setPaperTab}
            items={
              [
                { id: "projects", label: "Projects", icon: <FolderOpenDot size={14} /> },
                { id: "articles", label: "Articles", icon: <FileText size={14} /> },
                { id: "settings", label: "Settings" },
              ] satisfies TabItem[]
            }
          />
          <div className="flex items-center justify-between gap-3">
            <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
              Active tab: {paperTab}
            </span>
            <Button variant="destructive" size="sm" onClick={() => setConfirmOpen(true)}>
              Open Confirm Dialog
            </Button>
          </div>
        </div>

        <div className="rounded-[var(--ds-radius-md)] bg-(--ds-accent-solid) ds-paper-grain-accent p-5 flex flex-col justify-center gap-4">
          <Tabs
            ariaLabel="Accent surface tabs specimen"
            surface="accent"
            activeId={accentTab}
            onChange={setAccentTab}
            items={
              [
                { id: "selected", label: "Selected Work" },
                { id: "projects", label: "Projects" },
                { id: "archive", label: "Archive" },
              ] satisfies TabItem[]
            }
          />
          <span className="ds-font-mono text-xs text-(--ds-raw-bg-surface-light)/85">
            Active tab: {accentTab}
          </span>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete draft?"
        eyebrow="Specimen"
        description="This demonstrates the accessible native <dialog> confirmation wrapper that replaces window.confirm() across the admin portal."
        confirmLabel="Delete Draft"
        destructive
        onConfirm={() => setConfirmOpen(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

/**
 * Interactive specimen gallery covering all v10 Atoms, Molecules, and Portfolio Page Specimens.
 */
export function ComponentGallery({ themeMode }: ComponentGalleryProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [iconPressed, setIconPressed] = useState(false);
  const [grainEnabled, setGrainEnabled] = useState(true);
  const [publishPublic, setPublishPublic] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [category, setCategory] = useState("systems");
  const [codeSurface, setCodeSurface] = useState<"ink" | "paper">("ink");
  const [highlightsLoading, setHighlightsLoading] = useState(false);

  const atomsContent = (
    <div className="flex flex-col gap-10">
      {/* Buttons */}
      <div className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Buttons
          </h3>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            Button.tsx
          </span>
        </div>

        <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" trailingIcon={<ArrowRight size={15} />}>
              Primary Crimson
            </Button>
            <Button variant="ink" leadingIcon={<Download size={15} />}>
              E-Ink Solid
            </Button>
            <Button variant="secondary">Secondary Paper</Button>
            <Button variant="ghost">Ghost Action</Button>
            <Button variant="destructive" leadingIcon={<Trash2 size={15} />}>
              Delete Draft
            </Button>
          </div>

          <Divider />

          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" variant="primary" leadingIcon={<Plus size={14} />}>
              Small
            </Button>
            <Button size="md" variant="secondary">
              Medium (Default)
            </Button>
            <Button size="lg" variant="ink">
              Large CTA
            </Button>
            <Button variant="primary" grain="medium">
              Opt-in Grain
            </Button>
            <Button variant="primary" isLoading>
              Saving…
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
          </div>

          <Divider label="Icon Buttons (IconButton.tsx)" />

          <div className="flex flex-wrap items-center gap-3">
            <IconButton variant="primary" icon={<Plus size={15} />} label="Add item" />
            <IconButton variant="ink" icon={<Download size={15} />} label="Download" />
            <IconButton variant="secondary" icon={<Pencil size={15} />} label="Edit" />
            <IconButton
              variant="ghost"
              icon={<Sparkles size={15} />}
              label="Toggle highlight"
              pressed={iconPressed}
              onClick={() => setIconPressed((prev) => !prev)}
            />
            <IconButton variant="destructive" icon={<Trash2 size={15} />} label="Delete" />
            <IconButton variant="secondary" size="md" icon={<Search size={16} />} label="Search" />
            <IconButton variant="primary" icon={<Plus size={15} />} label="Saving" isLoading />
            <IconButton variant="secondary" icon={<Pencil size={15} />} label="Disabled" disabled />
          </div>
        </div>
      </div>

      {/* Links & Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
              Action Links
            </h3>
            <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
              ActionLink.tsx
            </span>
          </div>
          <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-4">
            <p className="text-sm text-(--ds-ink-secondary) m-0 leading-relaxed">
              Prose supports crisp{" "}
              <ActionLink href="#colors">inline crimson links</ActionLink> and
              external references like{" "}
              <ActionLink href="https://aamirhusain.me" external>
                live deployment
              </ActionLink>
              .
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <ActionLink variant="cta" href="#specimens">
                See all projects
              </ActionLink>
              <ActionLink variant="cta" href="https://github.com" external>
                GitHub Repo
              </ActionLink>
            </div>
            <div className="flex items-center gap-5 pt-1">
              <ActionLink variant="nav" active>
                about
              </ActionLink>
              <ActionLink variant="nav">resume</ActionLink>
              <ActionLink variant="nav">projects</ActionLink>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
              Badges &amp; Status Stamps
            </h3>
            <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
              Badge.tsx
            </span>
          </div>
          <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">TypeScript</Badge>
              <Badge variant="outline">React 19</Badge>
              <Badge variant="accent" icon={<Sparkles size={11} />}>
                v10 Spotlight
              </Badge>
              <Badge variant="ink">Edition 10</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="success" icon={<Check size={11} />}>
                Published
              </Badge>
              <Badge variant="warning" dot>
                Draft Staged
              </Badge>
              <Badge variant="error" dot>
                Build Failed
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge size="sm">sm chip</Badge>
              <Badge size="md">md chip</Badge>
              <Badge size="lg">lg chip</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Newspaper Dividers */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Editorial Rules &amp; Dividers
          </h3>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            Divider.tsx
          </span>
        </div>
        <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-5">
          <Divider variant="hairline" />
          <Divider variant="double" />
          <Divider variant="heavy" label="Section 02 // Selected Works" />
        </div>
      </div>

      {/* Form Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Form Controls &amp; Toggles
          </h3>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            Input · Select · Textarea · Checkbox · Switch
          </span>
        </div>
        <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label="Search Archive"
            placeholder="Filter by title or stack…"
            leadingIcon={<Search size={15} />}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            hint="Matches project titles, tags, and dates."
          />
          <Input
            label="Contact Email"
            type="email"
            required
            defaultValue="invalid-address"
            leadingIcon={<Mail size={15} />}
            error="Enter a valid email address with a domain."
          />
          <Select
            label="Editorial Section"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: "systems", label: "Distributed Systems" },
              { value: "frontend", label: "Frontend Architecture" },
              { value: "ai", label: "Applied AI Tooling" },
            ]}
            hint="Native select styled with paper tokens."
          />
          <Textarea
            label="Summary Excerpt"
            placeholder="Concise two-sentence editorial summary…"
            rows={2}
          />
          <div className="flex flex-col gap-3 pt-1">
            <Checkbox
              label="Feature on homepage spotlight"
              description="Pins this article to the top editorial grid."
              defaultChecked
            />
            <Checkbox label="Disabled archive lock" disabled />
          </div>
          <div className="flex flex-col gap-3 pt-1">
            <Switch
              label="Paper grain texture"
              description="Applies subtle archival noise overlay."
              checked={grainEnabled}
              onChange={(e) => setGrainEnabled(e.target.checked)}
            />
            <Switch
              label="Publish to public index"
              description="Toggles Firestore public visibility."
              checked={publishPublic}
              onChange={(e) => setPublishPublic(e.target.checked)}
            />
          </div>
        </div>
      </div>

      {/* Code & Skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
              Code &amp; Inline Markup
            </h3>
            <div
              role="group"
              aria-label="Code block surface"
              className="inline-flex items-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-0.5"
            >
              {(["ink", "paper"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={codeSurface === mode}
                  onClick={() => setCodeSurface(mode)}
                  className={`px-2 py-0.5 rounded-[var(--ds-radius-xs)] ds-font-mono text-[11px] capitalize transition-colors cursor-pointer ${
                    codeSurface === mode
                      ? "bg-(--ds-ink-primary) text-(--ds-bg-canvas)"
                      : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary)"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          <CodeBlock
            filename="FeaturedBanner.tsx"
            language="tsx"
            surface={codeSurface}
            code={SAMPLE_SNIPPET}
          />
          <p className="text-xs text-(--ds-ink-muted) m-0">
            Inline reference: <InlineCode>color-scheme: light dark;</InlineCode> resolves tokens without JS.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Loading Skeletons
          </h3>
          <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Skeleton variant="circle" />
              <div className="flex-1 flex flex-col gap-2">
                <Skeleton variant="text" className="w-2/3" />
                <Skeleton variant="text" className="w-1/2" />
              </div>
            </div>
            <ImageSkeleton size="full" showCaption />
          </div>
        </div>
      </div>
    </div>
  );

  const moleculesContent = (
    <div className="flex flex-col gap-10">
      {/* Callouts */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Callouts &amp; Alerts
          </h3>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            Callout.tsx
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Callout variant="editorial" title="Design Direction">
            Use crimson exclusively for focal markers, primary actions, and editorial emphasis.
          </Callout>
          <Callout variant="success" title="WCAG AA Verified">
            All foreground/background pairs exceed 4.5:1 text contrast in both modes.
          </Callout>
          <Callout variant="warning" title="Draft Visibility">
            Unpublished Firestore articles remain hidden from public visitors.
          </Callout>
          <Callout variant="error" title="Validation Guard">
            SVG uploads are rejected across Storage rules and client helpers.
          </Callout>
        </div>
      </div>

      {/* Native Dialog */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Native Modal Dialog
          </h3>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            Dialog.tsx
          </span>
        </div>
        <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 flex flex-col gap-3 max-w-xl">
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
            Top Layer
          </span>
          <h4 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Native &lt;dialog&gt; Specimen
          </h4>
          <p className="ds-font-sans text-sm text-(--ds-ink-secondary) m-0">
            Uses <InlineCode>showModal()</InlineCode> for native focus containment,{" "}
            <InlineCode>::backdrop</InlineCode> dimming, scroll locking via{" "}
            <InlineCode>overscroll-behavior: contain</InlineCode>, and Esc/light-dismiss.
          </p>
          <div className="pt-1">
            <Button variant="primary" size="sm" onClick={() => setDialogOpen(true)}>
              Open Modal Dialog
            </Button>
          </div>
        </div>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          eyebrow="Editorial Confirmation"
          title="Publish v10 Component Spec?"
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={() => setDialogOpen(false)}>
                Confirm
              </Button>
            </>
          }
        >
          Native <InlineCode>&lt;dialog&gt;</InlineCode> automatically makes the
          underlying page inert and returns keyboard focus to the trigger button when
          dismissed.
        </Dialog>
      </div>

      {/* Data Table */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Editorial Data Table
          </h3>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            Table.tsx
          </span>
        </div>
        <Table
          caption="Component Readiness Matrix"
          columns={[
            { key: "component", header: "Component" },
            { key: "layer", header: "Atomic Tier", mono: true },
            { key: "a11y", header: "Key Pattern" },
            { key: "status", header: "Status", align: "right" },
          ]}
          rows={[
            {
              component: <span className="font-medium text-(--ds-ink-primary)">Button</span>,
              layer: "Atom",
              a11y: "min-height targets + aria-busy loading",
              status: <Badge variant="success" size="sm">Ready</Badge>,
            },
            {
              component: <span className="font-medium text-(--ds-ink-primary)">IconButton</span>,
              layer: "Atom",
              a11y: "Required label + >=32px target",
              status: <Badge variant="success" size="sm">Ready</Badge>,
            },
            {
              component: <span className="font-medium text-(--ds-ink-primary)">Tabs</span>,
              layer: "Molecule",
              a11y: "Roving tabindex + arrow/Home/End keys",
              status: <Badge variant="success" size="sm">Ready</Badge>,
            },
            {
              component: <span className="font-medium text-(--ds-ink-primary)">ConfirmDialog</span>,
              layer: "Molecule",
              a11y: "Native showModal() + closedby fallback",
              status: <Badge variant="success" size="sm">Ready</Badge>,
            },
            {
              component: <span className="font-medium text-(--ds-ink-primary)">PaperSheet</span>,
              layer: "Atom",
              a11y: "Bottom-flush archival surface + paper grain",
              status: <Badge variant="success" size="sm">Ready</Badge>,
            },
          ]}
        />
      </div>

      {/* Tabs & Confirmation Dialog */}
      <TabsConfirmSpecimen />
    </div>
  );

  const specimensContent = (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
              Project Highlights Specimen
            </h3>
            <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
              ProjectHighlightList.tsx
            </span>
          </div>
          <Switch
            label="Preview loading skeletons"
            checked={highlightsLoading}
            onChange={(e) => setHighlightsLoading(e.target.checked)}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) px-6 py-4">
            <ProjectHighlightList
              surface="paper"
              items={SAMPLE_HIGHLIGHTS}
              isLoading={highlightsLoading}
              skeletonCount={4}
              ariaLabel="Project highlights paper specimen"
            />
          </div>

          <div className="rounded-[var(--ds-radius-md)] bg-(--ds-accent-solid) ds-paper-grain-accent px-6 py-4">
            <ProjectHighlightList
              surface="accent"
              items={SAMPLE_HIGHLIGHTS}
              isLoading={highlightsLoading}
              skeletonCount={4}
              ariaLabel="Project highlights vermilion red specimen"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <SpecimenSection
        id="atoms"
        index="04"
        title="Atomic Primitives"
        subtitle="Foundational controls, semantic links, tags, dividers, inputs, and code elements built for reuse across all v10 pages."
        agentNote="Import atoms from src/design/components. Use native HTML controls (<button>, <input>, <select>) with explicit labels."
      >
        <DualThemeFrame mode={themeMode}>{atomsContent}</DualThemeFrame>
      </SpecimenSection>

      <SpecimenSection
        id="molecules"
        index="05"
        title="Molecules & Patterns"
        subtitle="Composed editorial patterns combining atoms into accessible cards, callouts, keyboard-navigable tabs, tables, and native dialogs."
        agentNote="Prefer native <dialog> via Dialog.tsx and semantic <Table> with captions and tabular numerals."
      >
        <DualThemeFrame mode={themeMode}>{moleculesContent}</DualThemeFrame>
      </SpecimenSection>

      <SpecimenSection
        id="specimens"
        index="06"
        title="Portfolio Page Specimens"
        subtitle="Composite previews showing how project highlights look in the E-Ink & Vermilion design language."
        agentNote="Use these layouts as structural templates when refactoring v10 pages."
      >
        <DualThemeFrame mode={themeMode}>{specimensContent}</DualThemeFrame>
      </SpecimenSection>
    </>
  );
}
