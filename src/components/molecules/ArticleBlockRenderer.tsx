import "katex/dist/katex.min.css";
import {
  lazy,
  memo,
  ReactNode,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import katex from "katex";
import ReactMarkdown, { Components } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { FirebaseAppContext } from "../../context/firebaseAppContext";
import {
  ArticleBlockType,
  CodeBlockType,
  FormulaBlockType,
  ImageBlockType,
  ListBlockType,
  ParagraphBlockType,
  TableBlockType,
  TitleBlockType,
} from "../../data/datatypes";
import {
  Divider,
  ImageSkeleton,
  InlineCode,
  Skeleton,
  Table,
  TableColumn,
} from "../../design/components";
import { loadImgIntoCache } from "../../lib/firestoreLib";
import { getSafeLinkHref, isSafeStorageFilename } from "../../lib/urlUtils";
import { ImageLightbox } from "./ImageLightbox";

const LazyCodeBlock = lazy(() =>
  import("../../design/components/atoms/CodeBlock").then((m) => ({
    default: m.CodeBlock,
  }))
);

// Lifted outside components so ReactMarkdown doesn't rebuild plugin pipelines on every render
const REMARK_PLUGINS = [remarkGfm, remarkMath];
const REHYPE_PLUGINS = [rehypeKatex];

function isDirectImageUrl(url: string): boolean {
  if (!url || url.startsWith("//")) return false;
  if (url.startsWith("/")) return true;
  return url.startsWith("https://");
}

function getPreviewOverride(
  previewUrls: Record<string, string> | undefined,
  key: string
): string | null {
  if (!previewUrls || !key || !Object.hasOwn(previewUrls, key)) return null;
  const candidate = previewUrls[key];
  if (typeof candidate !== "string") return null;
  if (
    candidate.startsWith("blob:") ||
    candidate.startsWith("https://") ||
    (candidate.startsWith("/") && !candidate.startsWith("//"))
  ) {
    return candidate;
  }
  return null;
}

const MARKDOWN_PARAGRAPH_COMPONENTS: Components = {
  a: ({ href, children }) => {
    const safe = getSafeLinkHref(href);
    if (!safe) {
      return <span>{children}</span>;
    }
    return (
      <a
        href={safe.href}
        target={safe.external ? "_blank" : undefined}
        rel={safe.external ? "noopener noreferrer" : undefined}
        className="text-(--ds-accent-text) hover:text-(--ds-accent-text-hover) underline decoration-1 underline-offset-4 transition-colors duration-150"
      >
        {children}
      </a>
    );
  },
  h2: ({ children }) => (
    <h2 className="ds-font-serif text-[length:var(--ds-text-h2)] font-semibold text-(--ds-ink-primary) leading-tight mt-4 mb-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="ds-font-serif text-[length:var(--ds-text-h3)] font-semibold text-(--ds-ink-primary) leading-snug mt-2 mb-0">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="ds-font-sans text-[15px] sm:text-base leading-[1.72] text-(--ds-ink-secondary) m-0">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 m-0 flex flex-col gap-1.5 ds-font-sans text-[15px] sm:text-base text-(--ds-ink-secondary)">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 m-0 flex flex-col gap-1.5 ds-font-sans text-[15px] sm:text-base text-(--ds-ink-secondary)">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-[1.68]">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-(--ds-ink-primary)">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-2 pl-4 border-l-3 border-(--ds-accent-solid) ds-font-serif italic text-[length:var(--ds-text-lead)] text-(--ds-ink-primary) leading-relaxed">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="m-0 overflow-x-auto rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/55 p-3 ds-font-mono text-xs sm:text-sm text-(--ds-ink-primary)">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle)">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="px-3 py-2 border-b-2 border-(--ds-border-ink) bg-(--ds-bg-subtle)/60 ds-font-mono text-xs uppercase tracking-wider text-(--ds-ink-muted)">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 border-t border-(--ds-border-subtle) text-(--ds-ink-secondary)">
      {children}
    </td>
  ),
  hr: () => <Divider variant="hairline" className="my-2" />,
  code: ({ className, children }) => {
    const isFencedBlock = Boolean(className?.includes("language-"));
    if (isFencedBlock) {
      return (
        <code className="ds-font-mono text-xs sm:text-sm text-(--ds-ink-primary)">
          {children}
        </code>
      );
    }
    return <InlineCode>{children}</InlineCode>;
  },
};

const MARKDOWN_LIST_ITEM_COMPONENTS: Components = {
  a: MARKDOWN_PARAGRAPH_COMPONENTS.a,
  p: ({ children }) => <>{children}</>,
  strong: MARKDOWN_PARAGRAPH_COMPONENTS.strong,
  code: MARKDOWN_PARAGRAPH_COMPONENTS.code,
};

function BlockBorderFrame({
  border,
  children,
}: {
  border?: boolean;
  children: ReactNode;
}) {
  if (!border) {
    return <div className="w-full">{children}</div>;
  }
  return (
    <div className="w-full rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) border-l-3 border-l-(--ds-accent-solid) bg-(--ds-bg-subtle)/45 px-5 py-4">
      {children}
    </div>
  );
}

const ArticleTitleBlock = memo(function ArticleTitleBlock({ block }: { block: TitleBlockType }) {
  const renderHeading = () => {
    switch (block.level) {
      case 0:
        return (
          <h2 className="ds-font-serif text-[length:var(--ds-text-h2)] font-semibold text-(--ds-ink-primary) leading-tight tracking-tight pt-5 mt-2 border-t border-(--ds-border-subtle) mb-0">
            {block.content}
          </h2>
        );
      case 1:
        return (
          <h3 className="ds-font-serif text-[length:var(--ds-text-h3)] font-semibold text-(--ds-ink-primary) leading-snug tracking-tight mt-2 mb-0">
            {block.content}
          </h3>
        );
      default:
        return (
          <h4 className="ds-font-serif text-[length:var(--ds-text-h4)] font-semibold text-(--ds-ink-primary) leading-snug mt-1 mb-0">
            {block.content}
          </h4>
        );
    }
  };

  return <BlockBorderFrame border={block.border}>{renderHeading()}</BlockBorderFrame>;
});

const ArticleParagraphBlock = memo(function ArticleParagraphBlock({
  block,
}: {
  block: ParagraphBlockType;
}) {
  return (
    <BlockBorderFrame border={block.border}>
      <div className="flex flex-col gap-3">
        <ReactMarkdown
          remarkPlugins={REMARK_PLUGINS}
          rehypePlugins={REHYPE_PLUGINS}
          components={MARKDOWN_PARAGRAPH_COMPONENTS}
        >
          {typeof block.content === "string" ? block.content : ""}
        </ReactMarkdown>
      </div>
    </BlockBorderFrame>
  );
});

const ArticleListBlock = memo(function ArticleListBlock({ block }: { block: ListBlockType }) {
  const safeItems = Array.isArray(block.items) ? block.items : [];
  const listItems = safeItems.map((item, idx) => (
    <li key={idx} className="leading-[1.68]">
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={MARKDOWN_LIST_ITEM_COMPONENTS}
      >
        {typeof item === "string" ? item : ""}
      </ReactMarkdown>
    </li>
  ));

  return (
    <BlockBorderFrame border={block.border}>
      <div className="flex flex-col gap-2">
        {block.title && (
          <h4 className="ds-font-serif text-base font-semibold text-(--ds-ink-primary) m-0">
            {block.title}
          </h4>
        )}
        {block.ordered ? (
          <ol className="list-decimal pl-5 m-0 flex flex-col gap-1.5 ds-font-sans text-[15px] sm:text-base text-(--ds-ink-secondary)">
            {listItems}
          </ol>
        ) : (
          <ul className="list-disc pl-5 m-0 flex flex-col gap-1.5 ds-font-sans text-[15px] sm:text-base text-(--ds-ink-secondary)">
            {listItems}
          </ul>
        )}
      </div>
    </BlockBorderFrame>
  );
});

const ArticleCodeBlock = memo(function ArticleCodeBlock({ block }: { block: CodeBlockType }) {
  return (
    <BlockBorderFrame border={block.border}>
      <Suspense fallback={<Skeleton variant="block" className="h-28!" />}>
        <LazyCodeBlock
          language={block.language || "text"}
          code={typeof block.content === "string" ? block.content : ""}
          surface="paper"
        />
      </Suspense>
    </BlockBorderFrame>
  );
});

const ArticleFormulaBlock = memo(function ArticleFormulaBlock({
  block,
}: {
  block: FormulaBlockType;
}) {
  const mathRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mathRef.current;
    if (!el) return;
    try {
      katex.render(typeof block.content === "string" ? block.content : "", el, {
        displayMode: true,
        throwOnError: false,
        maxSize: 10,
        maxExpand: 1000,
      });
    } catch {
      el.textContent = block.content;
    }
  }, [block.content]);

  return (
    <BlockBorderFrame border={block.border}>
      <div className="w-full overflow-x-auto rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/35 px-4 py-3 text-center text-(--ds-ink-primary)">
        <div ref={mathRef} />
      </div>
    </BlockBorderFrame>
  );
});

const IMAGE_SIZE_CLASSES: Record<NonNullable<ImageBlockType["size"]>, string> = {
  sm: "max-w-[140px]",
  md: "max-w-[280px]",
  lg: "max-w-[440px]",
  xl: "max-w-[560px]",
};

const MOBILE_MEDIA_QUERY = "(max-width: 1023.98px)";
const mobileMediaListeners = new Set<() => void>();
let mobileMediaQueryList: MediaQueryList | null = null;

function notifyMobileMediaListeners() {
  for (const listener of mobileMediaListeners) {
    listener();
  }
}

function subscribeIsMobile(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  if (!mobileMediaQueryList) {
    mobileMediaQueryList = window.matchMedia(MOBILE_MEDIA_QUERY);
    mobileMediaQueryList.addEventListener("change", notifyMobileMediaListeners);
  }
  mobileMediaListeners.add(listener);
  return () => {
    mobileMediaListeners.delete(listener);
    if (mobileMediaListeners.size === 0 && mobileMediaQueryList) {
      mobileMediaQueryList.removeEventListener("change", notifyMobileMediaListeners);
      mobileMediaQueryList = null;
    }
  };
}

function getIsMobileSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return mobileMediaQueryList
    ? mobileMediaQueryList.matches
    : window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

function useIsMobile(): boolean {
  return useSyncExternalStore(subscribeIsMobile, getIsMobileSnapshot, () => false);
}

const ArticleImageBlock = memo(function ArticleImageBlock({
  block,
  imagePreviewUrls,
}: {
  block: ImageBlockType;
  imagePreviewUrls?: Record<string, string>;
}) {
  const firebaseAppContext = useContext(FirebaseAppContext);
  const trimmedUrl = typeof block.url === "string" ? block.url.trim() : "";
  const previewOverrideUrl = getPreviewOverride(imagePreviewUrls, trimmedUrl);
  const directUrl = previewOverrideUrl ?? (isDirectImageUrl(trimmedUrl) ? trimmedUrl : null);
  const validStorageFile = Boolean(trimmedUrl && isSafeStorageFilename(trimmedUrl));
  const imgPath =
    directUrl ?? (validStorageFile ? `proj_img/${block.projectId}/article/${trimmedUrl}` : "");

  const [loadedState, setLoadedState] = useState<{
    path: string;
    url: string | null;
  } | null>(null);
  const [imgStatus, setImgStatus] = useState<{
    url: string;
    status: "loaded" | "error";
  } | null>(null);
  const isMobile = useIsMobile();
  const [prevIsMobile, setPrevIsMobile] = useState(isMobile);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (prevIsMobile !== isMobile) {
    setPrevIsMobile(isMobile);
    if (!isMobile && isLightboxOpen) {
      setIsLightboxOpen(false);
    }
  }

  useEffect(() => {
    if (!imgPath || directUrl || !firebaseAppContext) return;

    let active = true;

    loadImgIntoCache(firebaseAppContext, imgPath)
      .then((url) => {
        if (!active) return;
        setLoadedState({ path: imgPath, url: url ?? null });
      })
      .catch(() => {
        if (active) {
          setLoadedState({ path: imgPath, url: null });
        }
      });

    return () => {
      active = false;
    };
  }, [directUrl, firebaseAppContext, imgPath]);

  const isResolvingUrl =
    Boolean(imgPath) && !directUrl && Boolean(firebaseAppContext) && loadedState?.path !== imgPath;
  const resolvedUrl =
    directUrl ?? (loadedState?.path === imgPath ? loadedState.url : null);
  const isImageDownloading =
    Boolean(resolvedUrl) && imgStatus?.url !== resolvedUrl;
  const hasImageError =
    Boolean(resolvedUrl) &&
    imgStatus?.url === resolvedUrl &&
    imgStatus.status === "error";
  const isLoading = isResolvingUrl || isImageDownloading;
  const widthClass = block.size ? `w-full ${IMAGE_SIZE_CLASSES[block.size]}` : "w-full";
  const canEnlarge = isMobile && !isLoading && Boolean(resolvedUrl) && !hasImageError;
  const altText = block.caption || "Article figure";

  const imageEl = resolvedUrl && !hasImageError ? (
    <img
      src={resolvedUrl}
      alt={altText}
      loading="lazy"
      decoding="async"
      onLoad={() => setImgStatus({ url: resolvedUrl, status: "loaded" })}
      onError={() => setImgStatus({ url: resolvedUrl, status: "error" })}
      className={
        isImageDownloading
          ? "absolute inset-0 w-full h-full object-contain opacity-0 pointer-events-none"
          : `${canEnlarge ? "w-full" : widthClass} h-auto rounded-[var(--ds-radius-xs)] border border-(--ds-border-subtle) object-contain block`
      }
    />
  ) : null;

  return (
    <BlockBorderFrame border={block.border}>
      <figure className="relative m-0 rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/40 p-3 sm:p-4 flex flex-col items-center gap-3 w-full">
        {isLoading && (
          <ImageSkeleton
            size={block.size ?? "full"}
            showCaption={Boolean(block.caption)}
            embedded
          />
        )}

        {imageEl ? (
          canEnlarge ? (
            <button
              type="button"
              aria-label={block.caption ? `Enlarge image: ${block.caption}` : "Enlarge image"}
              aria-haspopup="dialog"
              onClick={() => setIsLightboxOpen(true)}
              className={`${widthClass} p-0 m-0 bg-transparent border-0 rounded-[var(--ds-radius-xs)] cursor-zoom-in block active:scale-[0.99] transition-transform duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-accent-solid)`}
            >
              {imageEl}
            </button>
          ) : (
            imageEl
          )
        ) : !isLoading ? (
          <div className="w-full py-6 px-4 text-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) ds-font-mono text-xs text-(--ds-ink-muted)">
            {trimmedUrl ? `Image unavailable (${trimmedUrl})` : "No image selected"}
          </div>
        ) : null}

        {!isLoading && block.caption && (
          <figcaption className="ds-font-mono text-[11px] uppercase tracking-[0.08em] text-(--ds-ink-muted) text-center">
            {block.caption}
          </figcaption>
        )}
      </figure>

      {resolvedUrl && !hasImageError && (
        <ImageLightbox
          open={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          src={resolvedUrl}
          alt={altText}
          caption={block.caption}
        />
      )}
    </BlockBorderFrame>
  );
});

const ArticleTableBlock = memo(function ArticleTableBlock({ block }: { block: TableBlockType }) {
  const safeHeaders = Array.isArray(block.headers) ? block.headers : [];
  const safeContent = Array.isArray(block.content) ? block.content : [];

  const columns: TableColumn[] = safeHeaders.map((header, idx) => ({
    key: `col_${idx}`,
    header,
  }));

  const rows = safeContent.map((row) => {
    const cells = Array.isArray(row?.cells) ? row.cells : [];
    const record: Record<string, string> = {};
    safeHeaders.forEach((_, idx) => {
      record[`col_${idx}`] = cells[idx] ?? "";
    });
    return record;
  });

  return (
    <BlockBorderFrame border={block.border}>
      <Table
        caption="Article data table"
        hideCaption
        columns={columns}
        rows={rows}
      />
    </BlockBorderFrame>
  );
});

export interface ArticleBlockRendererProps {
  /** Structured Firestore article block payload. */
  block: ArticleBlockType;
  /** Editor-only local preview URL overrides (e.g. staged `blob:` URLs) keyed by `block.url`. */
  imagePreviewUrls?: Record<string, string>;
}

/**
 * Renders an editorial Firestore project article block using v10 archival newsprint typography.
 * Defensively guards malformed block shapes and lazy-loads `CodeBlock` to keep Prism out of the main chunk.
 */
export const ArticleBlockRenderer = memo(function ArticleBlockRenderer({
  block,
  imagePreviewUrls,
}: ArticleBlockRendererProps) {
  switch (block.type) {
    case "title":
      return <ArticleTitleBlock block={block} />;
    case "paragraph":
      return <ArticleParagraphBlock block={block} />;
    case "list":
      return <ArticleListBlock block={block} />;
    case "code":
      return <ArticleCodeBlock block={block} />;
    case "formula":
      return <ArticleFormulaBlock block={block} />;
    case "image":
      return <ArticleImageBlock block={block} imagePreviewUrls={imagePreviewUrls} />;
    case "table":
      return <ArticleTableBlock block={block} />;
    default:
      return null;
  }
});
