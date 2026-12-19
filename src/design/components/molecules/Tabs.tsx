import { CSSProperties, KeyboardEvent, ReactNode, useEffect, useId, useRef } from "react";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  /** Optional responsive visibility utility (e.g. "hidden lg:inline-flex"). */
  hiddenClassName?: string;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  surface?: "paper" | "accent";
  /** "automatic" selects on arrow focus; "manual" moves focus and selects on Enter/Space. */
  selectionMode?: "automatic" | "manual";
  /** Deterministic prefix for tab element IDs (matches panel `aria-labelledby`). */
  idPrefix?: string;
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
  style,
  className = "",
}: TabsProps<T>) {
  const generatedId = useId();
  const baseId = idPrefix ?? generatedId;
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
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

  const containerBorder =
    surface === "accent"
      ? "border-b border-(--ds-raw-bg-surface-light)/20"
      : "border-b border-(--ds-border-subtle)";

  const activeClasses =
    surface === "accent"
      ? "text-(--ds-raw-bg-surface-light) border-(--ds-raw-bg-surface-light)"
      : "text-(--ds-ink-primary) border-(--ds-accent-solid)";

  const inactiveClasses =
    surface === "accent"
      ? "text-(--ds-raw-bg-surface-light)/70 border-transparent hover:text-(--ds-raw-bg-surface-light)"
      : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary) hover:border-(--ds-border-strong)";

  const focusOutline =
    surface === "accent"
      ? "focus-visible:outline-(--ds-raw-bg-surface-light)"
      : "focus-visible:outline-(--ds-accent-text)";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      style={style}
      className={`flex items-center gap-3 sm:gap-5 overflow-x-auto snap-x snap-proximity ${containerBorder} ${className}`}
    >
      {items.map((item, idx) => {
        const isSelected = activeId === item.id;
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
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, idx)}
            className={`relative shrink-0 snap-start inline-flex items-center gap-2 py-2.5 px-0.5 bg-transparent border-0 border-b-2 -mb-px ds-font-mono text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${focusOutline} ${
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
