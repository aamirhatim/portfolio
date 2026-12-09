import { ReactNode } from "react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

export interface TableColumn {
  key: string;
  header: string;
  align?: "left" | "right";
  mono?: boolean;
}

export interface TableProps {
  caption: string;
  hideCaption?: boolean;
  columns: TableColumn[];
  rows: Record<string, ReactNode>[];
  /** Optional surface grain intensity. Defaults to 'off'. */
  grain?: GrainLevel;
  className?: string;
}

/**
 * Semantic newspaper data table with explicit caption, column scopes, and tabular numerals.
 */
export function Table({
  caption,
  hideCaption = false,
  columns,
  rows,
  grain = "off",
  className = "",
}: TableProps) {
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    grain,
    "surface",
    false
  );

  return (
    <div
      {...grainAttrs}
      className={`w-full overflow-x-auto rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) ${grainClass} ${className}`}
    >
      <table className="w-full border-collapse text-left text-sm">
        <caption
          className={
            hideCaption
              ? "visually-hidden"
              : "px-4 py-2.5 text-left ds-font-mono text-xs uppercase tracking-[0.1em] text-(--ds-ink-muted) border-b border-(--ds-border-subtle) bg-(--ds-bg-subtle)"
          }
        >
          {caption}
        </caption>
        <thead>
          <tr className="border-b-2 border-(--ds-border-ink) bg-(--ds-bg-subtle)/60">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-2.5 ds-font-mono text-xs font-medium uppercase tracking-wider text-(--ds-ink-muted) ${
                  col.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-(--ds-border-subtle)">
          {rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="hover:bg-(--ds-bg-hover)/55 transition-colors duration-100"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 text-(--ds-ink-secondary) align-top ${
                    col.align === "right" ? "text-right" : "text-left"
                  } ${col.mono ? "ds-font-mono ds-tabular text-xs" : ""}`}
                >
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
