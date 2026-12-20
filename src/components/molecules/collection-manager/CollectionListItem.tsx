import { KeyboardEvent, PointerEvent, useMemo } from "react";
import { ChevronDown, ChevronRight, GripVertical, Pencil, Trash2 } from "lucide-react";
import { FirestoreDocType } from "../../../data/datatypes";
import { Badge, IconButton, Table } from "../../../design/components";
import { CategoryMenuButton, CategoryOption } from "./CategoryMenuButton";

export interface CollectionListItemProps {
  doc: FirestoreDocType;
  summaryText: string;
  isExpanded: boolean;
  showDetails: boolean;
  showReorder?: boolean;
  canReorder?: boolean;
  reorderDisabledReason?: string;
  /** Renders the elevated floating copy that follows the cursor during a drag. */
  isOverlay?: boolean;
  isSavingOrder?: boolean;
  /** Preview order number displayed while a reorder is staged or actively dragged. */
  previewOrder?: number;
  /** True when the staged preview order differs from the persisted Firestore `order`. */
  isOrderChanged?: boolean;
  /** Category options for the inline Move-to dropdown menu. */
  categoryOptions?: CategoryOption[];
  /** Currently assigned category ID for this row. */
  currentCategoryId?: string;
  isMovingCategory?: boolean;
  onToggleExpand: () => void;
  onDragHandlePointerDown?: (docId: string, event: PointerEvent<HTMLButtonElement>) => void;
  onKeyboardMove?: (docId: string, direction: -1 | 1) => void;
  onMoveCategory?: (categoryId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Formats Firestore field values for display inside the expanded key/value table. */
function formatDetailValue(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  if (typeof val === "object") {
    if ("toDate" in val && typeof (val as { toDate?: unknown }).toDate === "function") {
      return (val as { toDate: () => Date }).toDate().toISOString().split("T")[0];
    }
    return JSON.stringify(val, null, 2);
  }
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
}

/**
 * Editorial ruled list row representing a single Firestore document inside `CollectionManager`.
 * Defers detail table formatting until the row is expanded.
 */
export function CollectionListItem({
  doc,
  summaryText,
  isExpanded,
  showDetails,
  showReorder = false,
  canReorder = false,
  reorderDisabledReason,
  isOverlay = false,
  isSavingOrder = false,
  previewOrder,
  isOrderChanged = false,
  categoryOptions,
  currentCategoryId,
  isMovingCategory = false,
  onToggleExpand,
  onDragHandlePointerDown,
  onKeyboardMove,
  onMoveCategory,
  onEdit,
  onDelete,
}: CollectionListItemProps) {
  const isArchived = Boolean(doc.data.archived);
  const isCurrent = Boolean(doc.data.isCurrent);
  const hasCategoryMenu = Boolean(categoryOptions && currentCategoryId && onMoveCategory);
  const savedOrder =
    typeof doc.data.order === "number" && Number.isFinite(doc.data.order)
      ? doc.data.order
      : null;
  const displayOrder = previewOrder ?? savedOrder;

  const detailRows = useMemo(() => {
    if (!showDetails || !isExpanded || isOverlay) return [];
    return Object.entries(doc.data).map(([key, val]) => ({
      field: key,
      value: (
        <span className="break-words whitespace-pre-wrap ds-font-sans text-sm text-(--ds-ink-secondary)">
          {formatDetailValue(val)}
        </span>
      ),
    }));
  }, [doc.data, isExpanded, isOverlay, showDetails]);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (!canReorder || isSavingOrder || isOverlay || event.button !== 0) return;
    onDragHandlePointerDown?.(doc.id, event);
  };

  const handleHandleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!canReorder || isSavingOrder || isOverlay) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      onKeyboardMove?.(doc.id, -1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      onKeyboardMove?.(doc.id, 1);
    }
  };

  return (
    <div
      data-doc-id={isOverlay ? undefined : doc.id}
      className={`rounded-[var(--ds-radius-sm)] border bg-(--ds-bg-surface) transition-colors duration-150 ${
        isOverlay
          ? "border-(--ds-accent-solid) shadow-xl ring-1 ring-(--ds-accent-solid)/30 scale-[1.012] cursor-grabbing"
          : "border-(--ds-border-subtle) hover:border-(--ds-border-strong)"
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-3">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          {showReorder && (
            <button
              type="button"
              data-drag-handle=""
              aria-label={
                reorderDisabledReason ??
                `Drag to reorder ${summaryText}, or use Up and Down arrow keys`
              }
              title={
                reorderDisabledReason ??
                `Drag to reorder (or press ↑/↓ keys)`
              }
              disabled={!isOverlay && (!canReorder || isSavingOrder)}
              tabIndex={isOverlay ? -1 : undefined}
              onPointerDown={handlePointerDown}
              onKeyDown={handleHandleKeyDown}
              className={`inline-flex shrink-0 items-center justify-center min-h-9 min-w-9 rounded-[var(--ds-radius-sm)] touch-none select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ds-accent-solid) disabled:opacity-40 disabled:cursor-not-allowed ${
                isOverlay
                  ? "text-(--ds-accent-text) cursor-grabbing"
                  : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary) hover:bg-(--ds-bg-subtle) cursor-grab active:cursor-grabbing"
              }`}
            >
              <GripVertical size={16} aria-hidden="true" />
            </button>
          )}

          {displayOrder !== null && (
            <Badge
              variant={isOrderChanged ? "accent" : "neutral"}
              size="sm"
              className="shrink-0 tabular-nums"
            >
              #{displayOrder}
            </Badge>
          )}

          {showDetails && (
            <IconButton
              icon={isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              label={isExpanded ? `Collapse ${summaryText}` : `Expand ${summaryText}`}
              aria-expanded={isExpanded}
              onClick={onToggleExpand}
            />
          )}

          <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
            <span className="ds-font-serif text-base font-semibold text-(--ds-ink-primary) truncate">
              {summaryText}
            </span>

            {isArchived && !hasCategoryMenu && (
              <Badge variant="outline" size="sm">
                Archived
              </Badge>
            )}
            {isCurrent && (
              <Badge variant="success" size="sm" dot>
                Current
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasCategoryMenu && categoryOptions && currentCategoryId && onMoveCategory && (
            <CategoryMenuButton
              itemLabel={summaryText}
              options={categoryOptions}
              currentCategoryId={currentCategoryId}
              isLoading={isMovingCategory}
              disabled={isSavingOrder}
              onSelect={onMoveCategory}
            />
          )}
          <IconButton
            icon={<Pencil size={15} />}
            label={`Edit ${summaryText}`}
            variant="ghost"
            disabled={isSavingOrder}
            onClick={onEdit}
          />
          <IconButton
            icon={<Trash2 size={15} />}
            label={`Delete ${summaryText}`}
            variant="ghost"
            disabled={isSavingOrder}
            className="text-(--ds-ink-muted) hover:bg-(--ds-status-error-soft)! hover:text-(--ds-status-error-text)!"
            onClick={onDelete}
          />
        </div>
      </div>

      {showDetails && isExpanded && !isOverlay && (
        <div className="px-3 sm:px-4 pb-4 pt-1 border-t border-(--ds-border-subtle) bg-(--ds-bg-subtle)/25">
          <Table
            caption={`Fields for ${summaryText}`}
            hideCaption
            columns={[
              { key: "field", header: "Field", mono: true },
              { key: "value", header: "Value" },
            ]}
            rows={detailRows}
            className="mt-3"
          />
        </div>
      )}
    </div>
  );
}
