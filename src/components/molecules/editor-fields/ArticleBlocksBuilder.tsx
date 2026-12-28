import { useEffect, useRef } from "react";
import { ArticleBlockType } from "../../../data/datatypes";
import { BlockHeaderControls } from "./BlockHeaderControls";
import { BlockToolbar } from "./BlockToolbar";
import { CodeEditor } from "./CodeEditor";
import { FormulaEditor } from "./FormulaEditor";
import { HeroImageEditor } from "./HeroImageEditor";
import { ImageEditor } from "./ImageEditor";
import { ListEditor } from "./ListEditor";
import { ParagraphEditor } from "./ParagraphEditor";
import { TableEditor } from "./TableEditor";
import { TitleEditor } from "./TitleEditor";

export interface EditorBlockEntry {
  /** Client-only React key stripped before persisting to Firestore. */
  _key: string;
  block: ArticleBlockType;
}

export interface ArticleBlocksBuilderProps {
  entries: EditorBlockEntry[];
  hasHero: boolean;
  existingImages: string[];
  imagePreviewUrls: Record<string, string>;
  onToggleHero: () => void;
  onAddBlock: (type: Exclude<ArticleBlockType["type"], "hero">) => void;
  onUpdateBlock: (index: number, updatedBlock: ArticleBlockType) => void;
  onDeleteBlock: (index: number) => void;
  onMoveBlock: (index: number, direction: "up" | "down") => void;
  onUpdateBlockBorder: (index: number, border: boolean) => void;
  onStageImage: (file: File) => string;
  onClearStagedImage: (filename: string) => void;
}

function getSafePreviewUrl(
  map: Record<string, string>,
  rawUrl: string
): string | undefined {
  const key = rawUrl.trim();
  if (!key || !Object.hasOwn(map, key)) return undefined;
  return map[key];
}

/**
 * Stacked block builder managing keyed article blocks and the bottom insertion toolbar.
 */
export function ArticleBlocksBuilder({
  entries,
  hasHero,
  existingImages,
  imagePreviewUrls,
  onToggleHero,
  onAddBlock,
  onUpdateBlock,
  onDeleteBlock,
  onMoveBlock,
  onUpdateBlockBorder,
  onStageImage,
  onClearStagedImage,
}: ArticleBlocksBuilderProps) {
  const heroCardRef = useRef<HTMLDivElement>(null);
  const shouldScrollToHeroRef = useRef(false);

  useEffect(() => {
    if (!hasHero || !shouldScrollToHeroRef.current) return;
    shouldScrollToHeroRef.current = false;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heroCardRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });
  }, [hasHero]);

  const handleToggleHero = () => {
    if (!hasHero) {
      shouldScrollToHeroRef.current = true;
    }
    onToggleHero();
  };

  const renderBlockEditor = (block: ArticleBlockType, idx: number) => {
    switch (block.type) {
      case "hero":
        return (
          <HeroImageEditor
            block={block}
            existingImages={existingImages}
            stagedPreviewUrl={getSafePreviewUrl(imagePreviewUrls, block.url)}
            onChange={(updated) => onUpdateBlock(idx, updated)}
            onStageImage={onStageImage}
            onClearStagedImage={onClearStagedImage}
          />
        );
      case "paragraph":
        return (
          <ParagraphEditor
            block={block}
            onChange={(updated) => onUpdateBlock(idx, updated)}
          />
        );
      case "title":
        return (
          <TitleEditor
            block={block}
            onChange={(updated) => onUpdateBlock(idx, updated)}
          />
        );
      case "image":
        return (
          <ImageEditor
            block={block}
            existingImages={existingImages}
            stagedPreviewUrl={getSafePreviewUrl(imagePreviewUrls, block.url)}
            onChange={(updated) => onUpdateBlock(idx, updated)}
            onStageImage={onStageImage}
            onClearStagedImage={onClearStagedImage}
          />
        );
      case "code":
        return (
          <CodeEditor
            block={block}
            onChange={(updated) => onUpdateBlock(idx, updated)}
          />
        );
      case "list":
        return (
          <ListEditor
            block={block}
            onChange={(updated) => onUpdateBlock(idx, updated)}
          />
        );
      case "formula":
        return (
          <FormulaEditor
            block={block}
            onChange={(updated) => onUpdateBlock(idx, updated)}
          />
        );
      case "table":
        return (
          <TableEditor
            block={block}
            onChange={(updated) => onUpdateBlock(idx, updated)}
          />
        );
      default: {
        const _exhaustive: never = block;
        return _exhaustive;
      }
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        {entries.map(({ _key, block }, idx) => (
          <div
            key={_key}
            ref={block.type === "hero" ? heroCardRef : undefined}
            className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/30 p-4 flex flex-col gap-4"
          >
            <BlockHeaderControls
              idx={idx}
              type={block.type}
              border={block.border}
              isFirst={idx === 0 || (idx === 1 && hasHero)}
              isLast={idx === entries.length - 1}
              showBorderToggle={block.type !== "hero"}
              showReorderControls={block.type !== "hero"}
              onBorderChange={(checked) => onUpdateBlockBorder(idx, checked)}
              onMoveUp={() => onMoveBlock(idx, "up")}
              onMoveDown={() => onMoveBlock(idx, "down")}
              onDelete={() => onDeleteBlock(idx)}
            />

            <div>{renderBlockEditor(block, idx)}</div>
          </div>
        ))}

        {entries.length === 0 && (
          <div className="rounded-[var(--ds-radius-md)] border border-dashed border-(--ds-border-strong) bg-(--ds-bg-subtle)/20 p-8 text-center ds-font-sans text-sm text-(--ds-ink-muted)">
            This article has no content blocks yet. Use the toolbar below to add headings, paragraphs, images, code, formulas, lists, or tables.
          </div>
        )}
      </div>

      <div className="flex justify-center pt-1">
        <BlockToolbar
          hasHero={hasHero}
          onToggleHero={handleToggleHero}
          onAddBlock={onAddBlock}
        />
      </div>
    </div>
  );
}
