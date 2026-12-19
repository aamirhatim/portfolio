import { FormulaBlockType } from "../../../data/datatypes";
import { Textarea } from "../../../design/components";

export interface FormulaEditorProps {
  block: FormulaBlockType;
  onChange: (updatedBlock: FormulaBlockType) => void;
}

/**
 * Display-mode KaTeX formula block editor.
 */
export function FormulaEditor({ block, onChange }: FormulaEditorProps) {
  return (
    <Textarea
      label="LaTeX Equation"
      rows={3}
      value={block.content}
      onChange={(event) => onChange({ ...block, content: event.target.value })}
      placeholder="e.g. \nabla \times \vec{E} = -\frac{\partial \vec{B}}{\partial t}"
      className="ds-font-mono text-xs leading-relaxed"
      spellCheck={false}
    />
  );
}
