import { Minus, Plus } from "lucide-react";
import { TableBlockType } from "../../../data/datatypes";
import { Button } from "../../../design/components";

export interface TableEditorProps {
  block: TableBlockType;
  onChange: (updatedBlock: TableBlockType) => void;
}

/**
 * Editable matrix grid preserving Firestore's `{ cells: string[] }[]` row wrapper schema
 * (Firestore forbids raw nested arrays).
 */
export function TableEditor({ block, onChange }: TableEditorProps) {
  const addTableCol = () => {
    const headers = [...block.headers, `Header ${block.headers.length + 1}`];
    const content = block.content.map((row) => ({
      ...row,
      cells: [...row.cells, ""],
    }));
    onChange({ ...block, headers, content });
  };

  const removeTableCol = () => {
    if (block.headers.length <= 1) return;
    const headers = block.headers.slice(0, -1);
    const content = block.content.map((row) => ({
      ...row,
      cells: row.cells.slice(0, -1),
    }));
    onChange({ ...block, headers, content });
  };

  const addTableRow = () => {
    const content = [...block.content, { cells: Array(block.headers.length).fill("") }];
    onChange({ ...block, content });
  };

  const removeTableRow = () => {
    if (block.content.length <= 1) return;
    onChange({ ...block, content: block.content.slice(0, -1) });
  };

  const updateTableHeader = (colIdx: number, value: string) => {
    const headers = [...block.headers];
    headers[colIdx] = value;
    onChange({ ...block, headers });
  };

  const updateTableCell = (rowIdx: number, colIdx: number, value: string) => {
    const content = block.content.map((row, r) => ({
      ...row,
      cells: row.cells.map((cell, c) => (r === rowIdx && c === colIdx ? value : cell)),
    }));
    onChange({ ...block, content });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="ds-font-mono text-xs text-(--ds-ink-muted) mr-1">
          Columns ({block.headers.length})
        </span>
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<Plus size={13} />}
          onClick={addTableCol}
        >
          Add Column
        </Button>
        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<Minus size={13} />}
          disabled={block.headers.length <= 1}
          onClick={removeTableCol}
          className="text-(--ds-status-error-text) hover:!bg-(--ds-status-error-soft)"
        >
          Remove Column
        </Button>
      </div>

      <div className="overflow-x-auto rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface)">
        <table className="min-w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b-2 border-(--ds-border-ink) bg-(--ds-bg-subtle)/60">
              {block.headers.map((header, colIdx) => (
                <th key={colIdx} className="p-1.5 min-w-[7rem]">
                  <input
                    type="text"
                    aria-label={`Column ${colIdx + 1} header`}
                    value={header}
                    onChange={(event) => updateTableHeader(colIdx, event.target.value)}
                    className="w-full rounded-[var(--ds-radius-xs)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) px-2 py-1.5 ds-font-mono text-xs font-medium text-(--ds-ink-primary) hover:border-(--ds-border-strong)"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-(--ds-border-subtle)">
            {block.content.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {row.cells.map((cell, colIdx) => (
                  <td key={colIdx} className="p-1.5">
                    <input
                      type="text"
                      aria-label={`Row ${rowIdx + 1}, Column ${colIdx + 1}`}
                      value={cell}
                      onChange={(event) => updateTableCell(rowIdx, colIdx, event.target.value)}
                      className="w-full rounded-[var(--ds-radius-xs)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) px-2 py-1.5 ds-font-sans text-xs text-(--ds-ink-secondary) hover:border-(--ds-border-strong)"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="ds-font-mono text-xs text-(--ds-ink-muted) mr-1">
          Rows ({block.content.length})
        </span>
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<Plus size={13} />}
          onClick={addTableRow}
        >
          Add Row
        </Button>
        <Button
          variant="ghost"
          size="sm"
          leadingIcon={<Minus size={13} />}
          disabled={block.content.length <= 1}
          onClick={removeTableRow}
          className="text-(--ds-status-error-text) hover:!bg-(--ds-status-error-soft)"
        >
          Remove Row
        </Button>
      </div>
    </div>
  );
}
