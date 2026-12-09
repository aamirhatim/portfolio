export type ArticleLayoutVariant = "bounded-box" | "page-scroll" | "flush-panel";

export type ArticleSurfaceMode = "paper" | "accent";

export interface ArticleLayoutOption {
  id: ArticleLayoutVariant;
  index: string;
  title: string;
  shortLabel: string;
  description: string;
  scrollBehavior: string;
  bestFor: string;
}

export interface MockArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface MockArticleMetric {
  component: string;
  metric: string;
  baseline: string;
  result: string;
}

export interface MockProjectArticle {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  readingTime: string;
  codeUrl?: string;
  videoUrl?: string;
  lead: string;
  figureCaption: string;
  figureNodes: { label: string; detail: string }[];
  sections: MockArticleSection[];
  codeFilename: string;
  codeLanguage: string;
  codeSnippet: string;
  calloutTitle: string;
  calloutBody: string;
  metrics: MockArticleMetric[];
  skills: string[];
}

export const ARTICLE_LAYOUT_OPTIONS: ArticleLayoutOption[] = [
  {
    id: "bounded-box",
    index: "OPTION A",
    title: "Bounded Scrollable Box",
    shortLabel: "Bounded Box",
    description:
      "Viewport-contained editorial card surrounded by vermilion red canvas breathing room on all four sides.",
    scrollBehavior: "Independent inner scroll",
    bestFor: "App-like split pane with constant vermilion frame",
  },
  {
    id: "page-scroll",
    index: "OPTION B",
    title: "Full-Page Scroll",
    shortLabel: "Page Scroll",
    description:
      "Article extends freely past the bottom fold so the document scrolls naturally while the logo button and list stay sticky.",
    scrollBehavior: "Browser viewport scroll",
    bestFor: "Long-form reading without a nested scroll trap",
  },
  {
    id: "flush-panel",
    index: "OPTION C",
    title: "Flush Side Panel",
    shortLabel: "Flush Panel",
    description:
      "Full-height sheet anchored flush against the top, right, and bottom edges of the viewport for maximum reading space.",
    scrollBehavior: "Independent inner scroll",
    bestFor: "High contrast sheet with maximum vertical & right-edge real estate",
  },
];

export const MOCK_ARTICLE_PROJECTS: MockProjectArticle[] = [
  {
    id: "distributed-ledger-engine",
    title: "Distributed Ledger Engine",
    subtitle: "Fault-tolerant consensus pipeline with deterministic replay",
    date: "2026-03",
    readingTime: "6 min read",
    codeUrl: "https://github.com/aamirhatim",
    videoUrl: "https://aamirhusain.me",
    lead: "Designed a deterministic Raft-inspired state machine in Rust and Go capable of replaying 100k state transitions per second across partitioned edge nodes without clock drift.",
    figureCaption: "PIPELINE TOPOLOGY // WRITE-AHEAD COMMIT STAGE TO SNAPSHOT ENGINE",
    figureNodes: [
      { label: "01 Ingress", detail: "Zero-copy frame parser" },
      { label: "02 Quorum", detail: "Pipelined appendEntries" },
      { label: "03 Replay", detail: "Deterministic log compaction" },
    ],
    sections: [
      {
        heading: "Architecture & Deterministic Ordering",
        paragraphs: [
          "Traditional distributed key-value stores intertwine network scheduling with state mutation, making subtle concurrency races painful to reproduce offline. By isolating all side effects behind a pure step function, every cluster node derives identical state strictly from its ordered commit log.",
          "Instead of passing raw wall-clock timestamps into application reducers, the leader attaches monotonic logical epochs to batched log entries. Followers verify epoch monotonicity before committing, eliminating split-brain lease overlap under asymmetric packet loss.",
        ],
        bullets: [
          "Separated network I/O workers from the single-writer deterministic state machine loop.",
          "Implemented segmented CRC32C write-ahead logs with lock-free read snapshots.",
          "Verified safety invariants using 50,000 randomized fault-injection simulation seeds.",
        ],
      },
      {
        heading: "Zero-Allocation Snapshot Compaction",
        paragraphs: [
          "Long-lived consensus logs quickly outgrow memory budgets if compaction stalls foreground writers. The engine forks a copy-on-write radix tree handle on background worker threads, streaming dense binary checkpoints directly to object storage while foreground commits continue uninterrupted.",
        ],
      },
    ],
    codeFilename: "StateMachine.ts",
    codeLanguage: "ts",
    codeSnippet: `export function applyCommittedBatch(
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
    calloutTitle: "Deterministic Fault Simulation",
    calloutBody:
      "By seeding every timer, packet drop, and node restart from a single 64-bit PRNG seed, CI can replay any rare cluster deadlock bit-for-bit on a developer laptop.",
    metrics: [
      {
        component: "Commit p99 Latency",
        metric: "Cross-AZ quorum",
        baseline: "18.4 ms",
        result: "6.2 ms",
      },
      {
        component: "Log Replay Rate",
        metric: "Cold recovery",
        baseline: "28k ops/s",
        result: "114k ops/s",
      },
      {
        component: "GC / Heap Churn",
        metric: "Steady state",
        baseline: "42 MB/s",
        result: "< 2 MB/s",
      },
    ],
    skills: ["Rust", "Go", "Raft Consensus", "Deterministic Testing", "Storage Systems"],
  },
  {
    id: "archival-eink-design-system",
    title: "Archival E-Ink Design System",
    subtitle: "Dual-theme token architecture and SVG distressed paper grain",
    date: "2026-01",
    readingTime: "5 min read",
    codeUrl: "https://github.com/aamirhatim",
    lead: "Built an editorial component system pairing warm newsprint (#F3EFE6) and carbon e-ink (#1C1B19) with crisp vermilion (#DE473C) and zero runtime JavaScript overhead for theme resolution.",
    figureCaption: "TOKEN PIPELINE // RAW PALETTE TIER TO SCOPED LIGHT-DARK RESOLUTION",
    figureNodes: [
      { label: "01 Palette", detail: "Archival raw hex scale" },
      { label: "02 Semantic", detail: "Native light-dark() tokens" },
      { label: "03 Texture", detail: "Coprime SVG noise grain" },
    ],
    sections: [
      {
        heading: "Zero-JS Theme Resolution",
        paragraphs: [
          "Most design systems toggle dark mode by imperatively mutating dozens of classes across portals and wrappers. Here, semantic CSS custom properties read native light-dark() directly against <meta name=\"color-scheme\">, letting independent split-screen surfaces preview light and dark simultaneously.",
          "Editorial print textures are synthesized using two inline fractalNoise SVG generators sized to coprime dimensions (420px and 277px), preventing visible tile seams even across 4K displays.",
        ],
        bullets: [
          "Accessible native <dialog> modals and roving-tabindex tabs with zero third-party UI kits.",
          "View Transitions API choreography staggering out lists cleanly before entering content.",
          "WCAG AA contrast audited across both light newsprint and vermilion accent surfaces.",
        ],
      },
      {
        heading: "Atomic Hierarchy & Motion",
        paragraphs: [
          "Rather than flattening multi-element lists into a single sliding container, every list row receives an indexed view-transition-name so projects glide in sequentially with natural editorial rhythm.",
        ],
      },
    ],
    codeFilename: "tokens.css",
    codeLanguage: "css",
    codeSnippet: `:root {
  --ds-bg-canvas: light-dark(var(--ds-raw-bg-canvas-light), var(--ds-raw-bg-canvas-dark));
  --ds-ink-primary: light-dark(var(--ds-raw-ink-primary-light), var(--ds-raw-ink-primary-dark));
  --ds-accent-solid: #de473c;
}`,
    calloutTitle: "Editorial Contrast Discipline",
    calloutBody:
      "Vermilion red is strictly reserved for primary actions, brand canvas surfaces, and focal punctuation so long-form articles remain effortless to read.",
    metrics: [
      {
        component: "Theme Runtime JS",
        metric: "Bundle weight",
        baseline: "14.2 kB",
        result: "0 kB",
      },
      {
        component: "Contrast Ratio",
        metric: "Body prose AA",
        baseline: "4.5:1",
        result: "13.1:1",
      },
    ],
    skills: ["Design Systems", "CSS Custom Properties", "View Transitions", "React", "a11y"],
  },
  {
    id: "zero-alloc-telemetry-probe",
    title: "Zero-Allocation Telemetry Probe",
    subtitle: "Sub-millisecond eBPF packet tracing for Kubernetes clusters",
    date: "2025-10",
    readingTime: "7 min read",
    codeUrl: "https://github.com/aamirhatim",
    videoUrl: "https://aamirhusain.me",
    lead: "Engineered a kernel-space eBPF collector that captures TCP retransmits, DNS timeouts, and HTTP tail latencies directly from socket tracepoints with less than 0.8% CPU overhead.",
    figureCaption: "KERNEL DATA PATH // TRACEPOINT RING BUFFER TO COLUMNAR EXPORT",
    figureNodes: [
      { label: "01 kprobe", detail: "sock_ops trace hooks" },
      { label: "02 RingBuf", detail: "Per-CPU lockless pages" },
      { label: "03 Collector", detail: "Pod label enrichment" },
    ],
    sections: [
      {
        heading: "Bypassing Sidecar Proxies",
        paragraphs: [
          "Service mesh sidecars simplify observability at the cost of extra socket hops, memory duplication, and tail latency spikes under heavy fan-out traffic. Moving instrumentation into kernel eBPF maps inspects live traffic across all pods on a host without restarting containers.",
        ],
        bullets: [
          "Aggregated histogram buckets inside kernel per-CPU array maps before userspace reads.",
          "Resolved container cgroup IDs to Kubernetes deployment metadata asynchronously.",
          "Eliminated heap allocations along the hot ring-buffer drain loop.",
        ],
      },
    ],
    codeFilename: "probe_ring.c",
    codeLanguage: "c",
    codeSnippet: `SEC("tracepoint/tcp/tcp_retransmit_skb")
int handle_retransmit(struct trace_event_raw_tcp_event_sk_skb *ctx) {
  u64 pid_tgid = bpf_get_current_pid_tgid();
  increment_retransmit_counter((u32)(pid_tgid >> 32));
  return 0;
}`,
    calloutTitle: "Safe Kernel Verifier Bounds",
    calloutBody:
      "Bounded loop unrolling and explicit pointer arithmetic checks ensure CO-RE bytecode loads cleanly across Linux 5.15 through 6.8 production kernels.",
    metrics: [
      {
        component: "Host CPU Tax",
        metric: "At 40k RPS/node",
        baseline: "6.4% (Sidecar)",
        result: "0.7% (eBPF)",
      },
      {
        component: "Tail Latency Added",
        metric: "p99 overhead",
        baseline: "+2.1 ms",
        result: "+0.03 ms",
      },
    ],
    skills: ["eBPF", "Linux Kernel", "Kubernetes", "Go", "Observability"],
  },
  {
    id: "wasm-shader-workbench",
    title: "WASM Shader Workbench",
    subtitle: "Browser-native compute graph for interactive raymarching",
    date: "2025-07",
    readingTime: "4 min read",
    codeUrl: "https://github.com/aamirhatim",
    lead: "Created a node-based signed-distance-field shader studio compiling visual node graphs directly into WGSL and WebGPU pipelines inside a zero-latency browser sandbox.",
    figureCaption: "GRAPH COMPILER // DAG LOWERING TO WEBGPU FRAGMENT PIPELINE",
    figureNodes: [
      { label: "01 AST", detail: "Typed SDF node graph" },
      { label: "02 Optimize", detail: "Common subexpression pass" },
      { label: "03 Render", detail: "WebGPU 120fps pass" },
    ],
    sections: [
      {
        heading: "Compiling Node Graphs on the Fly",
        paragraphs: [
          "Every drag on a smooth-minimum blending slider triggers an incremental topological sort in WebAssembly, lowering the active subgraph into WGSL shader source and hot-swapping the GPU pipeline cleanly without dropping frames.",
        ],
      },
    ],
    codeFilename: "sdfLower.rs",
    codeLanguage: "rust",
    codeSnippet: `pub fn smooth_min(d1: f32, d2: f32, k: f32) -> f32 {
  let h = (0.5 + 0.5 * (d2 - d1) / k).clamp(0.0, 1.0);
  d2 * (1.0 - h) + d1 * h - k * h * (1.0 - h)
}`,
    calloutTitle: "Worker-Isolated GPU Compilation",
    calloutBody:
      "AST validation and WGSL emission execute off the main thread in ~1.2 ms so UI sliders remain fluid even on complex multi-pass scenes.",
    metrics: [
      {
        component: "Recompile Time",
        metric: "40-node SDF graph",
        baseline: "24 ms",
        result: "1.4 ms",
      },
    ],
    skills: ["WebAssembly", "WebGPU", "Rust", "WGSL", "Computer Graphics"],
  },
  {
    id: "semantic-diff-inspector",
    title: "Semantic Diff Inspector",
    subtitle: "Tree-sitter structural AST diffing for pull request reviews",
    date: "2025-04",
    readingTime: "5 min read",
    codeUrl: "https://github.com/aamirhatim",
    lead: "Built an AST-aware code review viewer that suppresses formatting noise and highlights moved functions, renamed symbols, and changed control flow branches.",
    figureCaption: "SYNTAX ALIGNMENT // GUMTREE-STYLE SUBTREE MATCHING",
    figureNodes: [
      { label: "01 Parse", detail: "Incremental Tree-sitter" },
      { label: "02 Match", detail: "Isomorphic AST hashes" },
      { label: "03 Render", detail: "Semantic hunk alignment" },
    ],
    sections: [
      {
        heading: "Beyond Line-Oriented Diffs",
        paragraphs: [
          "Line-based Myers diffs explode whenever a developer extracts a helper function or adjusts wrapping indentation. Structural matching preserves identity across moves so reviewers immediately spot genuine logic edits.",
        ],
      },
    ],
    codeFilename: "matchTrees.ts",
    codeLanguage: "ts",
    codeSnippet: `export function isIsomorphic(a: SyntaxNode, b: SyntaxNode): boolean {
  return a.hash === b.hash && a.type === b.type && a.childCount === b.childCount;
}`,
    calloutTitle: "Noise Reduction Benchmark",
    calloutBody:
      "Evaluated across 400 open-source refactor commits, structural diffing collapsed 68% of spurious line deletions caused by brace reformatting.",
    metrics: [
      {
        component: "False Diff Hunks",
        metric: "Refactor commits",
        baseline: "34 lines/PR",
        result: "9 lines/PR",
      },
    ],
    skills: ["Tree-sitter", "TypeScript", "Compilers", "Developer Tooling"],
  },
  {
    id: "edge-kv-cache-router",
    title: "Edge KV Cache Router",
    subtitle: "Consistent-hash request coalescing across regional PoPs",
    date: "2025-01",
    readingTime: "5 min read",
    codeUrl: "https://github.com/aamirhatim",
    lead: "Reduced origin database stampedes by 92% with single-flight request collapsing and bounded-load consistent hashing over lightweight edge workers.",
    figureCaption: "EDGE COALESCING // BOUNDED-LOAD RING TOPOLOGY",
    figureNodes: [
      { label: "01 Hash", detail: "Jump consistent ring" },
      { label: "02 Collapse", detail: "In-flight promise join" },
      { label: "03 Revalidate", detail: "Stale-while-serve" },
    ],
    sections: [
      {
        heading: "Preventing Thundering Herds",
        paragraphs: [
          "When hot keys expire simultaneously across thousands of edge isolates, origin read replicas absorb massive redundant query bursts. Coalescing concurrent cold misses per PoP ensures at most one upstream fetch per interval.",
        ],
      },
    ],
    codeFilename: "singleFlight.ts",
    codeLanguage: "ts",
    codeSnippet: `export async function coalesce<T>(key: string, load: () => Promise<T>): Promise<T> {
  const inflight = pendingMap.get(key) as Promise<T> | undefined;
  if (inflight) return inflight;
  const promise = load().finally(() => pendingMap.delete(key));
  pendingMap.set(key, promise);
  return promise;
}`,
    calloutTitle: "Bounded-Load Spillover",
    calloutBody:
      "If any cache shard exceeds 1.25x average load, spillover requests automatically walk to the next healthy ring slot.",
    metrics: [
      {
        component: "Origin Read QPS",
        metric: "Peak flash traffic",
        baseline: "19,200/s",
        result: "1,480/s",
      },
    ],
    skills: ["Distributed Caching", "TypeScript", "Edge Runtime", "Networking"],
  },
  {
    id: "acoustic-room-solver",
    title: "Acoustic Room Solver",
    subtitle: "Finite-difference wave equation simulator for studio geometry",
    date: "2024-09",
    readingTime: "6 min read",
    codeUrl: "https://github.com/aamirhatim",
    lead: "Interactive 2D finite-difference time-domain acoustic simulator helping musicians inspect modal resonances and early reflection paths in irregular rooms.",
    figureCaption: "FDTD GRID // BOUNDARY ABSORPTION & MODAL FFT",
    figureNodes: [
      { label: "01 Mesh", detail: "Yee staggered grid" },
      { label: "02 Damping", detail: "Frequency-dependent PML" },
      { label: "03 Spectrum", detail: "Real-time FFT waterfall" },
    ],
    sections: [
      {
        heading: "Visualizing Standing Waves",
        paragraphs: [
          "Parallel drywall walls create stubborn low-frequency pressure nulls at listening positions. Stepping the discrete wave equation at 48 kHz reveals pressure buildup zones and tests bass-trap placement interactively.",
        ],
      },
    ],
    codeFilename: "stepWave.ts",
    codeLanguage: "ts",
    codeSnippet: `nextPressure[i] =
  2 * pressure[i] - prevPressure[i] + courantSq * laplacian(pressure, i);`,
    calloutTitle: "Courant Stability Guard",
    calloutBody:
      "Grid spacing Δx adapts automatically to the maximum simulated frequency to satisfy the CFL stability criterion.",
    metrics: [
      {
        component: "Grid Throughput",
        metric: "512x512 Yee lattice",
        baseline: "18 steps/frame",
        result: "64 steps/frame",
      },
    ],
    skills: ["DSP", "Numerical Methods", "Canvas", "TypeScript"],
  },
];
