import { Plus, X } from "lucide-react";
import { ListBlockType } from "../../../data/datatypes";
import { Button, Checkbox, IconButton, Input } from "../../../design/components";

export interface ListEditorProps {
  block: ListBlockType;
  onChange: (updatedBlock: ListBlockType) => void;
}

/**
 * Ordered or unordered list block editor with markdown-capable items.
 */
export function ListEditor({ block, onChange }: ListEditorProps) {
  const handleItemChange = (itemIdx: number, value: string) => {
    const items = [...block.items];
    items[itemIdx] = value;
    onChange({ ...block, items });
  };

  const handleAddItem = () => {
    onChange({ ...block, items: [...block.items, ""] });
  };

  const handleRemoveItem = (itemIdx: number) => {
    if (block.items.length <= 1) {
      onChange({ ...block, items: [""] });
      return;
    }
    onChange({
      ...block,
      items: block.items.filter((_, idx) => idx !== itemIdx),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Input
          type="text"
          label="List Title (optional)"
          value={block.title ?? ""}
          onChange={(event) => onChange({ ...block, title: event.target.value })}
          placeholder="Optional heading above list..."
          containerClassName="flex-1 min-w-[12rem]"
        />
        <div className="pb-2">
          <Checkbox
            label="Ordered (numbered)"
            checked={block.ordered}
            onChange={(event) => onChange({ ...block, ordered: event.target.checked })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-(--ds-ink-primary)">
          Items
        </span>

        <div className="flex flex-col gap-2">
          {block.items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="ds-font-mono text-xs text-(--ds-ink-muted) w-6 shrink-0 text-right">
                {block.ordered ? `${idx + 1}.` : "•"}
              </span>
              <Input
                type="text"
                label={`List item ${idx + 1}`}
                hideLabel
                value={item}
                onChange={(event) => handleItemChange(idx, event.target.value)}
                placeholder="List item text (Markdown supported)..."
                containerClassName="flex-1"
              />
              <IconButton
                icon={<X size={15} />}
                label={`Remove item ${idx + 1}`}
                className="text-(--ds-status-error-text) hover:!bg-(--ds-status-error-soft)"
                onClick={() => handleRemoveItem(idx)}
              />
            </div>
          ))}
        </div>

        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<Plus size={14} />}
          onClick={handleAddItem}
          className="w-fit mt-1 text-(--ds-accent-text) hover:text-(--ds-accent-text-hover)"
        >
          Add List Item
        </Button>
      </div>
    </div>
  );
}
