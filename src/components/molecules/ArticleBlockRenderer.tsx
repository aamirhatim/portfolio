import { ReactNode, useEffect, useRef, useState } from "react";
import katex from "katex";
import ReactMarkdown, { Components } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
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
  CodeBlock,
  InlineCode,
  Skeleton,
  Table,
  TableColumn,
} from "../../design/components";
import { loadImgIntoCache } from "../../lib/firestoreLib";

function isSafeHttpUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

const MARKDOWN_PARAGRAPH_COMPONENTS: Components = {
  a: ({ href, children }) => {
    const safeHref = isSafeHttpUrl(href);
    if (!safeHref) {
      return <span>{children}</span>;
    }
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-(--ds-accent-text) hover:text-(--ds-accent-text-hover) underline decoration-1 underline-offset-4 transition-colors duration-150"
      >
        {children}
      </a>
    );
  },
  p: ({ children }) => (
    <p className="ds-font-sans text-[15px] sm:text-base leading-[1.7] text-(--ds-ink-secondary) m-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-(--ds-ink-primary)">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-1 border-l-2 border-(--ds-accent-solid) pl-4 italic text-(--ds-ink-secondary)">
      {children}
    </blockquote>
  ),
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
    <div className="w-full rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/50 p-5">
      {children}
    </div>
  );
}

function ArticleTitleBlock({ block }: { block: TitleBlockType }) {
  const renderHeading = () => {
    switch (block.level) {
      case 0:
        return (
          <h2 className="ds-font-serif text-[length:var(--ds-text-h2)] font-semibold text-(--ds-ink-primary) leading-tight mt-4 mb-0">
            {block.content}
          </h2>
        );
      case 1:
        return (
          <h3 className="ds-font-display text-[length:var(--ds-text-h3)] font-normal tracking-[0.02em] text-(--ds-ink-primary) leading-tight mt-2 mb-0">
            {block.content}
          </h3>
        );
      case 2:
        return (
          <h4 className="ds-font-serif text-[length:var(--ds-text-h4)] font-semibold text-(--ds-ink-primary) leading-snug mt-1 mb-0">
            {block.content}
          </h4>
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
}

function ArticleParagraphBlock({ block }: { block: ParagraphBlockType }) {
  return (
    <BlockBorderFrame border={block.border}>
      <div className="flex flex-col gap-3">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={MARKDOWN_PARAGRAPH_COMPONENTS}
        >
          {block.content}
        </ReactMarkdown>
      </div>
    </BlockBorderFrame>
  );
}

function ArticleListBlock({ block }: { block: ListBlockType }) {
  const listItems = block.items.map((item, idx) => (
    <li key={idx} className="leading-[1.65]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={MARKDOWN_LIST_ITEM_COMPONENTS}
      >
        {item}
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
}

function ArticleCodeBlock({ block }: { block: CodeBlockType }) {
  return (
    <BlockBorderFrame border={block.border}>
      <CodeBlock
        language={block.language}
        code={block.content}
        surface="paper"
      />
    </BlockBorderFrame>
  );
}

function ArticleFormulaBlock({ block }: { block: FormulaBlockType }) {
  const mathRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mathRef.current) {
      katex.render(block.content, mathRef.current, {
        displayMode: true,
        throwOnError: false,
      });
    }
  }, [block.content]);

  return (
    <BlockBorderFrame border={block.border}>
      <div className="w-full overflow-x-auto py-2 text-center text-(--ds-ink-primary)">
        <div ref={mathRef} />
      </div>
    </BlockBorderFrame>
  );
}

const IMAGE_SIZE_CLASSES: Record<NonNullable<ImageBlockType["size"]>, string> = {
  sm: "max-w-[140px]",
  md: "max-w-[280px]",
  lg: "max-w-[440px]",
  xl: "max-w-[560px]",
};

function ArticleImageBlock({ block }: { block: ImageBlockType }) {
  const firebaseAppContext = useFirebaseAppContext();
  const imgPath = `/proj_img/${block.projectId}/article/${block.url}`;
  const [loadedState, setLoadedState] = useState<{
    path: string;
    url: string | null;
  } | null>(null);

  useEffect(() => {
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
  }, [firebaseAppContext, imgPath]);

  const isLoading = loadedState?.path !== imgPath;
  const resolvedUrl = loadedState?.path === imgPath ? loadedState.url : null;
  const widthClass = block.size ? IMAGE_SIZE_CLASSES[block.size] : "w-full";

  return (
    <BlockBorderFrame border={block.border}>
      <figure className="m-0 flex flex-col items-center gap-2.5 w-full">
        {isLoading ? (
          <Skeleton variant="block" className={`!h-52 w-full ${widthClass}`} />
        ) : resolvedUrl ? (
          <img
            src={resolvedUrl}
            alt={block.caption || block.url}
            loading="lazy"
            className={`w-full ${widthClass} h-auto rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) object-contain block`}
          />
        ) : (
          <div className="w-full py-6 px-4 text-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/50 ds-font-mono text-xs text-(--ds-ink-muted)">
            Image unavailable ({block.url})
          </div>
        )}
        {block.caption && (
          <figcaption className="ds-font-mono text-xs text-(--ds-ink-muted) text-center">
            {block.caption}
          </figcaption>
        )}
      </figure>
    </BlockBorderFrame>
  );
}

function ArticleTableBlock({ block }: { block: TableBlockType }) {
  const columns: TableColumn[] = block.headers.map((header, idx) => ({
    key: `col_${idx}`,
    header,
  }));

  const rows = block.content.map((row) => {
    const record: Record<string, string> = {};
    block.headers.forEach((_, idx) => {
      record[`col_${idx}`] = row.cells[idx] ?? "";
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
}

export interface ArticleBlockRendererProps {
  block: ArticleBlockType;
}

/**
 * Renders an editorial Firestore project article block using v10 archival paper tokens.
 */
export function ArticleBlockRenderer({ block }: ArticleBlockRendererProps) {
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
      return <ArticleImageBlock block={block} />;
    case "table":
      return <ArticleTableBlock block={block} />;
    default:
      return null;
  }
}
