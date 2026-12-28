import { Fragment, useCallback, useState } from "react";
import { PanelTop } from "lucide-react";
import { ArticleBlockType } from "../../../data/datatypes";
import { BlockHeaderControls } from "./BlockHeaderControls";
import { BlockToolbar } from "./BlockToolbar";
import { CodeEditor } from "./CodeEditor";
import { FormulaEditor } from "./FormulaEditor";
import { HeroImageEditor } from "./HeroImageEditor";
import { ImageEditor } from "./ImageEditor";
import { InlineBlockInserter } from "./InlineBlockInserter";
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
  onAddHero: () => void;
  onAddBlock: (
    type: Exclude<ArticleBlockType["type"], "hero">,
    insertIndex?: number
  ) => void;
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
  onAddHero,
  onAddBlock,
  onUpdateBlock,
  onDeleteBlock,
  onMoveBlock,
  onUpdateBlockBorder,
  onStageImage,
  onClearStagedImage,
}: ArticleBlocksBuilderProps) {
  const [openInsertKey, setOpenInsertKey] = useState<string | null>(null);
  const handleCloseInserter = useCallback(() => setOpenInsertKey(null), []);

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
      <div className="flex flex-col gap-2">
        {!hasHero && (
          <button
            type="button"
            onClick={onAddHero}
            className="w-full inline-flex items-center justify-center gap-2 min-h-10 [@media(pointer:coarse)]:min-h-11 px-4 py-2 rounded-[var(--ds-radius-md)] border border-dashed border-(--ds-border-strong) bg-(--ds-bg-subtle)/20 ds-font-mono text-xs uppercase tracking-[0.08em] text-(--ds-ink-muted) hover:border-(--ds-accent-solid) hover:text-(--ds-accent-text) hover:bg-(--ds-accent-soft)/30 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-accent-solid)"
          >
            <PanelTop size={15} aria-hidden="true" />
            <span>Add Hero Image</span>
          </button>
        )}

        {entries.map(({ _key, block }, idx) => (
          <Fragment key={_key}>
            <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/30 p-4 flex flex-col gap-4">
              <BlockHeaderControls
                idx={idx}
                type={block.type}
                border={block.border}
                isFirst={idx === 0 || (idx === 1 && hasHero)}
                isLast={idx === entries.length - 1}
                showBorderToggle={block.type !== "hero"}
                showReorderControls={block.type !== "hero"}
                onBorderChange={(checked) => onUpdateBlockBorder(idx, checked)}
                onMoveUp={() => {
                  setOpenInsertKey(null);
                  onMoveBlock(idx, "up");
                }}
                onMoveDown={() => {
                  setOpenInsertKey(null);
                  onMoveBlock(idx, "down");
                }}
                onDelete={() => {
                  setOpenInsertKey(null);
                  onDeleteBlock(idx);
                }}
              />

              <div>{renderBlockEditor(block, idx)}</div>
            </div>

            {idx < entries.length - 1 && (
              <InlineBlockInserter
                isOpen={openInsertKey === _key}
                ariaLabel={`Insert block between ${idx + 1} and ${idx + 2}`}
                onOpen={() => setOpenInsertKey(_key)}
                onClose={handleCloseInserter}
                onInsert={(type) => {
                  setOpenInsertKey(null);
                  onAddBlock(type, idx + 1);
                }}
              />
            )}
          </Fragment>
        ))}

        {entries.length === 0 && (
          <div className="rounded-[var(--ds-radius-md)] border border-dashed border-(--ds-border-strong) bg-(--ds-bg-subtle)/20 p-8 text-center ds-font-sans text-sm text-(--ds-ink-muted)">
            This article has no content blocks yet. Add a hero image above or use the toolbar below to add headings, paragraphs, images, code, formulas, lists, or tables.
          </div>
        )}
      </div>

      <div className="flex justify-center pt-1">
        <BlockToolbar onAddBlock={(type) => onAddBlock(type)} />
      </div>
    </div>
  );
}
