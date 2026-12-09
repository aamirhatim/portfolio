import { KeyboardEvent, ReactNode, useId, useRef, useState } from "react";

export interface TabItem {
  id: string;
  label: string;
  badge?: string;
  content: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  defaultTabId?: string;
  ariaLabel: string;
  className?: string;
}

/**
 * Accessible ARIA tablist with roving tabIndex, Arrow/Home/End keyboard navigation, and crimson active rule.
 */
export function Tabs({
  items,
  defaultTabId,
  ariaLabel,
  className = "",
}: TabsProps) {
  const baseId = useId();
  const [activeId, setActiveId] = useState(defaultTabId ?? items[0]?.id ?? "");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );
  const currentTab = items[activeIndex];

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = items.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const target = items[nextIdx];
      if (target) {
        setActiveId(target.id);
        tabRefs.current[nextIdx]?.focus();
      }
    }
  };

  if (items.length === 0) return null;

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-center gap-1 overflow-x-auto border-b border-(--ds-border-subtle)"
      >
        {items.map((item, idx) => {
          const isSelected = item.id === currentTab?.id;
          const tabId = `${baseId}-tab-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveId(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`inline-flex items-center gap-2 min-h-10 px-3.5 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors duration-150 cursor-pointer ${
                isSelected
                  ? "border-(--ds-accent-solid) text-(--ds-ink-primary)"
                  : "border-transparent text-(--ds-ink-muted) hover:text-(--ds-ink-primary) hover:border-(--ds-border-strong)"
              }`}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="ds-font-mono text-[11px] px-1.5 py-0.5 rounded-[var(--ds-radius-xs)] bg-(--ds-bg-subtle) text-(--ds-ink-muted)">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {currentTab && (
        <div
          id={`${baseId}-panel-${currentTab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${currentTab.id}`}
          tabIndex={0}
          className="rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-4 text-sm text-(--ds-ink-secondary)"
        >
          {currentTab.content}
        </div>
      )}
    </div>
  );
}
