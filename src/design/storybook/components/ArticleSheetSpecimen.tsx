import { useId, useState } from "react";
import { ArticleType, ProjectType } from "../../../data/datatypes";
import { ProjectArticleSheet } from "../../../components/organisms/ProjectArticleSheet";

const SAMPLE_PROJECT: ProjectType = {
  id: "distributed-ledger-engine",
  publishDate: "2026-03-14",
  title: "Distributed Ledger Engine & Deterministic Replay",
  subtitle:
    "Isolating cluster state transitions behind a pure reducer with zero-allocation write-ahead compaction.",
  description:
    "Engineered a deterministic consensus state machine capable of replaying 114k transitions per second across partitioned cluster nodes without clock drift.",
  skills: ["Rust", "Go", "Raft Consensus", "Storage Systems", "Distributed Traces"],
  img: "",
  code: "https://github.com/aamirhatim",
  video: "https://aamirhusain.me",
  spotlight: true,
};

const SAMPLE_ARTICLE: ArticleType = {
  createdAt: "2026-03-01",
  publishDate: "2026-03-14",
  public: true,
  blocks: [
    {
      order: 1,
      projectId: "distributed-ledger-engine",
      border: false,
      type: "paragraph",
      content:
        "Most consensus engines entangle network scheduling with state mutation, making subtle concurrency races painful to reproduce offline. By extracting every side effect behind `applyCommittedBatch`, each node derives identical snapshots directly from its ordered write-ahead log.",
    },
    {
      order: 2,
      projectId: "distributed-ledger-engine",
      border: false,
      type: "paragraph",
      content:
        "> “Treat every cluster event—timers, elections, packet drops—as deterministic log input, and distributed debugging becomes single-threaded replay.”",
    },
    {
      order: 3,
      projectId: "distributed-ledger-engine",
      border: false,
      type: "title",
      level: 0,
      content: "Deterministic Epoch Ordering",
    },
    {
      order: 4,
      projectId: "distributed-ledger-engine",
      border: false,
      type: "list",
      title: "Core safety invariants",
      ordered: false,
      items: [
        "Decoupled asynchronous socket I/O workers from the single-writer reducer thread.",
        "Verified `epoch` monotonicity across **50,000** seeded fault-injection runs.",
        "Streamed copy-on-write radix tree checkpoints to object storage without write stalls.",
      ],
    },
    {
      order: 5,
      projectId: "distributed-ledger-engine",
      border: false,
      type: "code",
      language: "typescript",
      content: `export function applyCommittedBatch(
  state: LedgerSnapshot,
  entries: readonly LogEntry[],
): LedgerSnapshot {
  let next = state;
  for (const entry of entries) {
    if (entry.epoch < next.lastEpoch) {
      throw new Error(\`Stale epoch \${entry.epoch} < \${next.lastEpoch}\`);
    }
    next = reduceDeterministic(next, entry);
  }
  return next;
}`,
    },
    {
      order: 6,
      projectId: "distributed-ledger-engine",
      border: true,
      type: "formula",
      content: "P_{\\text{quorum}} = \\left\\lfloor \\frac{N}{2} \\right\\rfloor + 1, \\quad \\Delta t_{\\text{lease}} < \\frac{T_{\\text{election}}}{2}",
    },
    {
      order: 7,
      projectId: "distributed-ledger-engine",
      border: false,
      type: "table",
      headers: ["Benchmark", "Workload", "Baseline", "Measured"],
      content: [
        { cells: ["Commit p99 Latency", "Cross-AZ quorum", "18.4 ms", "6.2 ms"] },
        { cells: ["Log Replay Rate", "Cold recovery", "28k ops/s", "114k ops/s"] },
        { cells: ["Heap Churn", "Steady state", "42 MB/s", "< 2 MB/s"] },
      ],
    },
  ],
};

type SpecimenViewState = "published" | "brief" | "body-loading" | "loading";

const STATE_OPTIONS: { id: SpecimenViewState; label: string }[] = [
  { id: "published", label: "Published Write-Up" },
  { id: "brief", label: "Brief Only Fallback" },
  { id: "body-loading", label: "Body & Image Skeleton" },
  { id: "loading", label: "Full Article Skeleton" },
];

/**
 * Renders the live production ProjectArticleSheet component inside Storybook
 * so editorial typography, rules, paper grain, and Light/Dark themes can be iterated directly.
 */
export function ArticleSheetSpecimen() {
  const titleId = useId();
  const [viewState, setViewState] = useState<SpecimenViewState>("published");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
          Live Component: <code className="text-(--ds-ink-primary)">ProjectArticleSheet.tsx</code> +{" "}
          <code className="text-(--ds-ink-primary)">ArticleBlockRenderer.tsx</code>
        </span>

        <div
          role="group"
          aria-label="Article sheet specimen state"
          className="inline-flex items-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-0.5"
        >
          {STATE_OPTIONS.map((opt) => {
            const active = viewState === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setViewState(opt.id)}
                className={`px-2.5 py-1 rounded-[var(--ds-radius-xs)] text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-(--ds-accent-solid) text-(--ds-on-accent)"
                    : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary)"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <ProjectArticleSheet
        project={viewState === "loading" ? null : SAMPLE_PROJECT}
        article={viewState === "published" ? SAMPLE_ARTICLE : null}
        isLoadingProject={viewState === "loading"}
        isLoadingArticle={viewState === "loading" || viewState === "body-loading"}
        grain="low"
        titleId={titleId}
      />
    </div>
  );
}
