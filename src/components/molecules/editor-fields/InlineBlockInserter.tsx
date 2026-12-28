import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { ArticleBlockType } from "../../../data/datatypes";
import { BlockToolbar } from "./BlockToolbar";

export interface InlineBlockInserterProps {
  isOpen: boolean;
  ariaLabel?: string;
  onOpen: () => void;
  onClose: () => void;
  onInsert: (type: Exclude<ArticleBlockType["type"], "hero">) => void;
}

/**
 * Between-block `+` divider that expands the shared `BlockToolbar` inline on click.
 * Closes via its `X` button, `Escape`, clicking outside, or selecting a block to insert.
 */
export function InlineBlockInserter({
  isOpen,
  ariaLabel = "Insert block here",
  onOpen,
  onClose,
  onInsert,
}: InlineBlockInserterProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        triggerRef.current?.focus();
      }
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onCloseRef.current();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  const handleCloseAndRestoreFocus = () => {
    restoreFocusRef.current = true;
    onClose();
  };

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center py-0.5"
    >
      {isOpen ? (
        <BlockToolbar
          onAddBlock={onInsert}
          onClose={handleCloseAndRestoreFocus}
          autoFocusFirst
        />
      ) : (
        <div className="relative flex w-full items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 border-t border-(--ds-border-subtle)/60"
          />
          <button
            ref={triggerRef}
            type="button"
            aria-label={ariaLabel}
            title={ariaLabel}
            aria-expanded={false}
            onClick={onOpen}
            className="relative z-10 inline-flex h-6 w-6 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 items-center justify-center rounded-full border border-(--ds-border-subtle) bg-(--ds-bg-surface) text-(--ds-ink-muted) transition-colors duration-150 cursor-pointer hover:border-(--ds-accent-solid) hover:text-(--ds-accent-text) hover:bg-(--ds-accent-soft)/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-accent-solid)"
          >
            <Plus size={13} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
