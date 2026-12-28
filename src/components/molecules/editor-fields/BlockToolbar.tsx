import { FocusEvent, KeyboardEvent, ReactNode, useRef, useState } from "react";
import {
  ALargeSmall,
  Code,
  Grid3X3,
  Image as ImageIcon,
  List,
  PanelTop,
  SquareFunction,
  Type,
} from "lucide-react";
import { ArticleBlockType } from "../../../data/datatypes";
import { IconButton } from "../../../design/components";

const BLOCK_ACTIONS: {
  type: ArticleBlockType["type"];
  label: string;
  icon: ReactNode;
}[] = [
  { type: "hero", label: "Add Hero Image", icon: <PanelTop size={16} /> },
  { type: "title", label: "Add Heading", icon: <ALargeSmall size={16} /> },
  { type: "paragraph", label: "Add Paragraph", icon: <Type size={16} /> },
  { type: "image", label: "Add Image", icon: <ImageIcon size={16} /> },
  { type: "code", label: "Add Code Block", icon: <Code size={16} /> },
  { type: "list", label: "Add List", icon: <List size={16} /> },
  { type: "formula", label: "Add LaTeX Formula", icon: <SquareFunction size={16} /> },
  { type: "table", label: "Add Table", icon: <Grid3X3 size={16} /> },
];

export interface BlockToolbarProps {
  hasHero: boolean;
  onToggleHero: () => void;
  onAddBlock: (type: Exclude<ArticleBlockType["type"], "hero">) => void;
}

/**
 * Accessible horizontal toolbar for inserting article blocks with single tab-stop roving tabindex.
 * The Hero button acts as a toggle enforcing a single hero block pinned at the top.
 */
export function BlockToolbar({ hasHero, onToggleHero, onAddBlock }: BlockToolbarProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = BLOCK_ACTIONS.length;
    let nextIndex: number;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (activeIndex + 1) % count;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = (activeIndex - 1 + count) % count;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = count - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    setActiveIndex(nextIndex);
    btnRefs.current[nextIndex]?.focus();
  };

  const handleFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const foundIdx = btnRefs.current.findIndex((el) => el === target);
    if (foundIdx !== -1 && foundIdx !== activeIndex) {
      setActiveIndex(foundIdx);
    }
  };

  return (
    <div
      role="toolbar"
      aria-label="Add content block"
      onKeyDown={handleKeyDown}
      onFocusCapture={handleFocusCapture}
      className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-1.5 shadow-[var(--ds-shadow-paper)]"
    >
      {BLOCK_ACTIONS.map((action, idx) => {
        const isHero = action.type === "hero";
        const label = isHero
          ? hasHero
            ? "Remove Hero Image"
            : "Add Hero Image"
          : action.label;

        return (
          <IconButton
            key={action.type}
            ref={(el: HTMLButtonElement | null) => {
              btnRefs.current[idx] = el;
            }}
            icon={action.icon}
            label={label}
            variant="ghost"
            pressed={isHero ? hasHero : undefined}
            className={
              isHero && hasHero
                ? "bg-(--ds-accent-soft) text-(--ds-accent-text) hover:bg-(--ds-accent-soft)!"
                : undefined
            }
            tabIndex={activeIndex === idx ? 0 : -1}
            onClick={() => {
              if (action.type === "hero") {
                onToggleHero();
              } else {
                onAddBlock(action.type);
              }
            }}
          />
        );
      })}
    </div>
  );
}
