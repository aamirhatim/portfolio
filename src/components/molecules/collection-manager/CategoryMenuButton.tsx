import { KeyboardEvent, ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, FolderInput } from "lucide-react";
import { IconButton } from "../../../design/components";

export interface CategoryOption {
  /** Stable category identifier. */
  id: string;
  /** Display label shown in the tab and menu. */
  label: string;
  /** Optional leading icon rendered inside the menu option. */
  icon?: ReactNode;
  /** Disables selecting this option when provided (displayed as a short hint). */
  disabledReason?: string;
}

export interface CategoryMenuButtonProps {
  /** Accessible context name (e.g. the project title). */
  itemLabel: string;
  /** Ordered destination categories. */
  options: CategoryOption[];
  /** Currently assigned category ID. */
  currentCategoryId: string;
  /** Disables the trigger and shows a spinner while a category move persists. */
  isLoading?: boolean;
  /** Disables opening the menu (e.g. while a batch order save is in flight). */
  disabled?: boolean;
  /** Called when the user chooses a different category. */
  onSelect: (categoryId: string) => void;
}

interface MenuCoords {
  top: number;
  left: number;
  flipUp: boolean;
}

const MENU_WIDTH = 200;
const MENU_GAP = 6;
const ESTIMATED_MENU_HEIGHT = 156;

/**
 * Compact icon trigger that opens a portaled accessible dropdown menu for moving
 * an item between mutually exclusive categories (e.g. Selected Work, Projects, Archive).
 */
export function CategoryMenuButton({
  itemLabel,
  options,
  currentCategoryId,
  isLoading = false,
  disabled = false,
  onSelect,
}: CategoryMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < ESTIMATED_MENU_HEIGHT && rect.top > ESTIMATED_MENU_HEIGHT;
    const rawLeft = rect.right - MENU_WIDTH;
    const left = Math.max(8, Math.min(rawLeft, window.innerWidth - MENU_WIDTH - 8));
    const top = flipUp ? rect.top - MENU_GAP : rect.bottom + MENU_GAP;
    setCoords({ top, left, flipUp });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const focusIdx = Math.max(
      0,
      options.findIndex((opt) => opt.id === currentCategoryId && !opt.disabledReason)
    );
    const frameId = window.requestAnimationFrame(() => {
      itemRefs.current[focusIdx]?.focus({ preventScroll: true });
    });

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (menuRef.current?.contains(target) || triggerRef.current?.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    };

    const handleScrollOrResize = () => {
      setOpen(false);
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [currentCategoryId, open, options]);

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const enabledIndexes = options
      .map((opt, idx) => (!opt.disabledReason || opt.id === currentCategoryId ? idx : -1))
      .filter((idx) => idx >= 0);
    if (enabledIndexes.length === 0) return;

    const activeIndex = itemRefs.current.findIndex((el) => el === document.activeElement);
    const currentPos = enabledIndexes.indexOf(activeIndex);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIdx = enabledIndexes[(currentPos + 1) % enabledIndexes.length];
      itemRefs.current[nextIdx]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prevIdx =
        enabledIndexes[(currentPos - 1 + enabledIndexes.length) % enabledIndexes.length];
      itemRefs.current[prevIdx]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      itemRefs.current[enabledIndexes[0]]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      itemRefs.current[enabledIndexes[enabledIndexes.length - 1]]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  const handleChoose = (opt: CategoryOption) => {
    if (opt.disabledReason && opt.id !== currentCategoryId) return;
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
    if (opt.id !== currentCategoryId) {
      onSelect(opt.id);
    }
  };

  return (
    <>
      <IconButton
        ref={triggerRef}
        icon={<FolderInput size={15} />}
        label={`Move ${itemLabel} to another category`}
        variant="ghost"
        isLoading={isLoading}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={
          open
            ? "bg-(--ds-bg-subtle)! text-(--ds-ink-primary)!"
            : "text-(--ds-ink-muted)"
        }
        onClick={() => setOpen((prev) => !prev)}
      />

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            data-cursor-surface="paper"
            aria-label={`Move ${itemLabel} to category`}
            onKeyDown={handleMenuKeyDown}
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${MENU_WIDTH}px`,
              transform: coords.flipUp ? "translateY(-100%)" : undefined,
              zIndex: 70,
            }}
            className="rounded-[var(--ds-radius-sm)] border border-(--ds-border-strong) bg-(--ds-bg-surface) shadow-lg py-1 flex flex-col"
          >
            <div
              role="presentation"
              className="px-3 py-1.5 ds-font-mono text-[10px] uppercase tracking-[0.12em] text-(--ds-ink-muted) border-b border-(--ds-border-subtle)"
            >
              Move to
            </div>
            {options.map((opt, idx) => {
              const isCurrent = opt.id === currentCategoryId;
              const isDisabled = Boolean(opt.disabledReason) && !isCurrent;
              return (
                <button
                  key={opt.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isCurrent}
                  aria-disabled={isDisabled || undefined}
                  disabled={isDisabled}
                  title={isDisabled ? opt.disabledReason : undefined}
                  onClick={() => handleChoose(opt)}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left ds-font-sans text-sm transition-colors focus-visible:outline-none focus-visible:bg-(--ds-bg-subtle) ${
                    isDisabled
                      ? "text-(--ds-ink-muted) opacity-60 cursor-not-allowed"
                      : isCurrent
                        ? "text-(--ds-accent-text) font-medium bg-(--ds-accent-soft)/45 cursor-pointer"
                        : "text-(--ds-ink-primary) hover:bg-(--ds-bg-subtle) cursor-pointer"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {opt.icon && (
                      <span className="inline-flex shrink-0 opacity-80" aria-hidden="true">
                        {opt.icon}
                      </span>
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isCurrent ? (
                    <Check size={14} className="shrink-0" aria-hidden="true" />
                  ) : isDisabled ? (
                    <span className="ds-font-mono text-[10px] shrink-0">{opt.disabledReason}</span>
                  ) : null}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
