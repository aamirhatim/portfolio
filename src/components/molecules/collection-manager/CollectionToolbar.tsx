import {
  ListChevronsDownUp,
  ListChevronsUpDown,
  Plus,
  RefreshCw,
  Save,
} from "lucide-react";
import { Button, IconButton, TabItem, Tabs } from "../../../design/components";
import { SearchInput } from "../SearchInput";

export interface CollectionToolbarProps {
  collectionName: string;
  itemCount: number;
  disableAdd: boolean;
  showDetails: boolean;
  enableSearch: boolean;
  searchQuery: string;
  hasPendingOrder: boolean;
  isBusy: boolean;
  isSavingOrder: boolean;
  categoryTabs?: {
    items: TabItem[];
    activeId: string;
    activeLabel: string;
    ariaLabel: string;
    idPrefix: string;
    onChange: (id: string) => void;
  };
  onSearchChange: (value: string) => void;
  onAddNew: () => void;
  onRefresh: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onDiscardOrder: () => void;
  onSaveOrder: () => void;
}

/**
 * Unified collection toolbar supporting both categorized (tab nav left, compact icon actions right)
 * and uncategorized (Add New + actions + item count left, search right) layouts without JSX duplication.
 */
export function CollectionToolbar({
  collectionName,
  itemCount,
  disableAdd,
  showDetails,
  enableSearch,
  searchQuery,
  hasPendingOrder,
  isBusy,
  isSavingOrder,
  categoryTabs,
  onSearchChange,
  onAddNew,
  onRefresh,
  onExpandAll,
  onCollapseAll,
  onDiscardOrder,
  onSaveOrder,
}: CollectionToolbarProps) {
  const utilityButtons = (
    <>
      <IconButton
        icon={<RefreshCw size={15} />}
        label={`Refresh ${collectionName}`}
        variant="secondary"
        disabled={isBusy}
        onClick={onRefresh}
      />

      {showDetails && itemCount > 0 && (
        <>
          <IconButton
            icon={<ListChevronsUpDown size={16} />}
            label="Expand all documents"
            variant="secondary"
            onClick={onExpandAll}
          />
          <IconButton
            icon={<ListChevronsDownUp size={16} />}
            label="Collapse all documents"
            variant="secondary"
            onClick={onCollapseAll}
          />
        </>
      )}
    </>
  );

  const rightControls = (
    <div className="flex flex-wrap items-center gap-2 ml-auto">
      {hasPendingOrder && (
        <div
          role="region"
          aria-label="Unsaved order changes"
          className="flex items-center gap-2 shrink-0"
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={onDiscardOrder}
          >
            Discard
          </Button>
          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Save size={15} />}
            isLoading={isSavingOrder}
            disabled={isBusy && !isSavingOrder}
            onClick={onSaveOrder}
          >
            Save Order
          </Button>
        </div>
      )}

      {enableSearch && (
        <SearchInput
          label="Search documents"
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={`Search ${collectionName}...`}
        />
      )}

      {categoryTabs && (
        <div className="flex items-center gap-1.5 shrink-0">
          {!disableAdd && (
            <IconButton
              icon={<Plus size={15} />}
              label={`Add new to ${categoryTabs.activeLabel}`}
              variant="primary"
              disabled={isBusy}
              onClick={onAddNew}
            />
          )}
          {utilityButtons}
        </div>
      )}
    </div>
  );

  if (categoryTabs) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={categoryTabs.items}
          activeId={categoryTabs.activeId}
          onChange={categoryTabs.onChange}
          ariaLabel={categoryTabs.ariaLabel}
          selectionMode="automatic"
          idPrefix={categoryTabs.idPrefix}
          className="border-b-0"
        />
        {rightControls}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 shrink-0">
        {!disableAdd && (
          <Button
            variant="primary"
            size="sm"
            leadingIcon={<Plus size={15} />}
            disabled={isBusy}
            onClick={onAddNew}
          >
            Add New
          </Button>
        )}
        {utilityButtons}
        <span className="ds-font-mono text-[11px] uppercase tracking-[0.1em] text-(--ds-ink-muted) ml-1 hidden sm:inline">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>
      {rightControls}
    </div>
  );
}
