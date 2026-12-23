import { CSSProperties, KeyboardEvent, ReactNode, useEffect, useId, useRef } from "react";

export interface TabItem<T extends string = string> {
  /** Unique tab identifier. */
  id: T;
  /** Visible uppercase tab label. */
  label: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Optional responsive visibility utility (e.g. `"hidden lg:inline-flex"`). */
  hiddenClassName?: string;
}

export interface TabsProps<T extends string = string> {
  /** Ordered list of tabs. */
  items: TabItem<T>[];
  /** Currently active tab ID. */
  activeId: T;
  /** Callback fired when a tab is selected. */
  onChange: (id: T) => void;
  /** Accessible name for the `tablist`. */
  ariaLabel: string;
  /** Surface polarity matching paper or vermilion/dark accent backgrounds. */
  surface?: "paper" | "accent";
  /** `"automatic"` selects on arrow focus; `"manual"` moves focus and selects on Enter/Space. */
  selectionMode?: "automatic" | "manual";
  /** Deterministic prefix for tab IDs (and optional `aria-controls` panel link). */
  idPrefix?: string;
  /** Optional panel ID suffix for `aria-controls` (defaults to `${idPrefix}-panel-${id}` when `idPrefix` is set). */
  controlsPanelId?: (id: T) => string;
  /** Shows the bottom hairline rule beneath the tablist. Defaults to `true`. */
  showBorder?: boolean;
  style?: CSSProperties;
  className?: string;
}

/**
 * Single-row accessible underline tablist matching v10's editorial monospace tabs
 * with roving tabindex, arrow/Home/End navigation, and non-shifting active state.
 */
export function Tabs<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  surface = "paper",
  selectionMode = "automatic",
  idPrefix,
  controlsPanelId,
  showBorder = true,
  style,
  className = "",
}: TabsProps<T>) {
  const generatedId = useId();
  const baseId = idPrefix ?? generatedId;
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasMountedRef = useRef(false);

  // Scroll newly selected tabs into view without jumping the viewport on initial mount
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const activeEl = tabRefs.current[activeId];
    activeEl?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeId]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const visibleItems = items.filter((item) => {
      const el = tabRefs.current[item.id];
      return Boolean(el && el.offsetParent !== null);
    });
    const list = visibleItems.length > 0 ? visibleItems : items;
    const currentPos = list.findIndex((item) => item.id === items[idx]?.id);
    const safePos = currentPos === -1 ? 0 : currentPos;

    let targetItem: TabItem<T> | undefined;
    switch (event.key) {
      case "ArrowRight":
        targetItem = list[(safePos + 1) % list.length];
        break;
      case "ArrowLeft":
        targetItem = list[(safePos - 1 + list.length) % list.length];
        break;
      case "Home":
        targetItem = list[0];
        break;
      case "End":
        targetItem = list[list.length - 1];
        break;
      default:
        return;
    }

    if (!targetItem) return;
    event.preventDefault();
    tabRefs.current[targetItem.id]?.focus();
    if (selectionMode === "automatic") {
      onChange(targetItem.id);
    }
  };

  // Use an inset bottom shadow instead of `-mb-px` on tabs so `overflow-x-auto`
  // never causes a 1px vertical overflow / scrollbar.
  const containerBorder = showBorder
    ? surface === "accent"
      ? "shadow-[inset_0_-1px_0_var(--ds-on-accent-rule)]"
      : "shadow-[inset_0_-1px_0_var(--ds-border-subtle)]"
    : "";

  const activeClasses =
    surface === "accent"
      ? "text-(--ds-on-accent-ink) border-(--ds-on-accent-ink)"
      : "text-(--ds-ink-primary) border-(--ds-accent-solid)";

  const inactiveClasses =
    surface === "accent"
      ? "text-(--ds-on-accent-muted) border-transparent hover:text-(--ds-on-accent-ink) hover:border-(--ds-on-accent-border)"
      : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary) hover:border-(--ds-border-strong)";

  const focusOutline =
    surface === "accent"
      ? "focus-visible:outline-(--ds-on-accent-ink)"
      : "focus-visible:outline-(--ds-accent-text)";

  // Ensure the first tab remains reachable by keyboard even if the active tab is hidden via CSS
  const firstItemId = items[0]?.id;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      style={style}
      className={`flex items-center gap-3 sm:gap-5 overflow-x-auto snap-x snap-proximity ${containerBorder} ${className}`}
    >
      {items.map((item, idx) => {
        const isSelected = activeId === item.id;
        const isTabbable = isSelected || (!items.some((i) => i.id === activeId) && item.id === firstItemId);
        const panelId = controlsPanelId
          ? controlsPanelId(item.id)
          : idPrefix
            ? `${idPrefix}-panel`
            : undefined;

        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[item.id] = el;
            }}
            id={`${baseId}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={panelId}
            tabIndex={isTabbable ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, idx)}
            className={`relative shrink-0 snap-start inline-flex items-center gap-2 py-2.5 [@media(pointer:coarse)]:min-h-11 px-0.5 bg-transparent border-0 border-b-2 ds-font-mono text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${focusOutline} ${
              isSelected ? activeClasses : inactiveClasses
            } ${item.hiddenClassName ?? ""}`}
          >
            {item.icon && (
              <span className="inline-flex shrink-0 items-center" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
