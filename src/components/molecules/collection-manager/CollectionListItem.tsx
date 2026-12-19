import { useMemo } from "react";
import { ChevronDown, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { FirestoreDocType } from "../../../data/datatypes";
import { Badge, IconButton, Table } from "../../../design/components";

export interface CollectionListItemProps {
  doc: FirestoreDocType;
  summaryText: string;
  isExpanded: boolean;
  showDetails: boolean;
  onToggleExpand: () => void;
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
  onToggleExpand,
  onEdit,
  onDelete,
}: CollectionListItemProps) {
  const isSpotlight = Boolean(doc.data.spotlight);
  const isArchived = Boolean(doc.data.archived);
  const isCurrent = Boolean(doc.data.isCurrent);
  const hasOrder = typeof doc.data.order === "number";

  const detailRows = useMemo(() => {
    if (!showDetails || !isExpanded) return [];
    return Object.entries(doc.data).map(([key, val]) => ({
      field: key,
      value: (
        <span className="break-words whitespace-pre-wrap ds-font-sans text-sm text-(--ds-ink-secondary)">
          {formatDetailValue(val)}
        </span>
      ),
    }));
  }, [doc.data, isExpanded, showDetails]);

  return (
    <div className="rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) transition-colors hover:border-(--ds-border-strong)">
      <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-3">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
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

            {hasOrder && (
              <Badge variant="neutral" size="sm">
                #{doc.data.order as number}
              </Badge>
            )}
            {isSpotlight && (
              <Badge variant="accent" size="sm">
                Spotlight
              </Badge>
            )}
            {isArchived && (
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
          <IconButton
            icon={<Pencil size={15} />}
            label={`Edit ${summaryText}`}
            variant="ghost"
            onClick={onEdit}
          />
          <IconButton
            icon={<Trash2 size={15} />}
            label={`Delete ${summaryText}`}
            variant="ghost"
            className="text-(--ds-ink-muted) hover:bg-(--ds-status-error-soft)! hover:text-(--ds-status-error-text)!"
            onClick={onDelete}
          />
        </div>
      </div>

      {showDetails && isExpanded && (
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
