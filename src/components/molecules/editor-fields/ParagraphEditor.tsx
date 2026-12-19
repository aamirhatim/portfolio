import { ParagraphBlockType } from "../../../data/datatypes";
import { Textarea } from "../../../design/components";

export interface ParagraphEditorProps {
  block: ParagraphBlockType;
  onChange: (updatedBlock: ParagraphBlockType) => void;
}

/**
 * Markdown/math paragraph editor backed by the v10 Textarea atom.
 */
export function ParagraphEditor({ block, onChange }: ParagraphEditorProps) {
  return (
    <Textarea
      label="Content (Markdown & LaTeX supported)"
      rows={5}
      value={block.content}
      onChange={(event) => onChange({ ...block, content: event.target.value })}
      placeholder="Write paragraph text..."
      className="ds-font-serif text-base leading-relaxed"
    />
  );
}
