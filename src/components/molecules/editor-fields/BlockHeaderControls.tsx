import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { ArticleBlockType } from "../../../data/datatypes";
import { Badge, Checkbox, IconButton } from "../../../design/components";

export interface BlockHeaderControlsProps {
  idx: number;
  type: ArticleBlockType["type"];
  border: boolean;
  isFirst: boolean;
  isLast: boolean;
  showBorderToggle?: boolean;
  showReorderControls?: boolean;
  onBorderChange: (checked: boolean) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}

/**
 * Header bar for each article editor block card with index/type stamp, border toggle, reorder, and delete actions.
 */
export function BlockHeaderControls({
  idx,
  type,
  border,
  isFirst,
  isLast,
  showBorderToggle = true,
  showReorderControls = true,
  onBorderChange,
  onMoveUp,
  onMoveDown,
  onDelete,
}: BlockHeaderControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-(--ds-border-subtle)">
      <div className="flex items-center gap-2">
        <Badge variant="ink" size="sm">
          #{idx + 1}
        </Badge>
        <Badge variant="outline" size="sm">
          {type.toUpperCase()}
        </Badge>
      </div>

      <div className="flex items-center gap-2">
        {showBorderToggle && (
          <Checkbox
            label="Border"
            checked={border}
            onChange={(event) => onBorderChange(event.target.checked)}
          />
        )}

        {showBorderToggle && showReorderControls && (
          <span aria-hidden="true" className="h-4 w-px bg-(--ds-border-subtle) mx-1" />
        )}

        {showReorderControls && (
          <>
            <IconButton
              icon={<ChevronUp size={15} />}
              label={`Move block ${idx + 1} up`}
              disabled={isFirst}
              onClick={onMoveUp}
            />
            <IconButton
              icon={<ChevronDown size={15} />}
              label={`Move block ${idx + 1} down`}
              disabled={isLast}
              onClick={onMoveDown}
            />
          </>
        )}

        {(showBorderToggle || showReorderControls) && (
          <span aria-hidden="true" className="h-4 w-px bg-(--ds-border-subtle) mx-1" />
        )}

        <IconButton
          icon={<Trash2 size={15} />}
          label={`Delete block ${idx + 1}`}
          className="text-(--ds-status-error-text) hover:bg-(--ds-status-error-soft)!"
          onClick={onDelete}
        />
      </div>
    </div>
  );
}
