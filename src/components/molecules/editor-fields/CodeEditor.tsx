import { CodeBlockType } from "../../../data/datatypes";
import { Input, Textarea } from "../../../design/components";

export interface CodeEditorProps {
  block: CodeBlockType;
  onChange: (updatedBlock: CodeBlockType) => void;
}

/**
 * Syntax-highlighted code block editor with language identifier and monospace textarea.
 */
export function CodeEditor({ block, onChange }: CodeEditorProps) {
  return (
    <div className="flex flex-col gap-3">
      <Input
        type="text"
        label="Language"
        value={block.language}
        onChange={(event) => onChange({ ...block, language: event.target.value })}
        placeholder="e.g. typescript, python, cpp"
        containerClassName="max-w-xs"
        className="ds-font-mono text-xs"
      />
      <Textarea
        label="Code Content"
        rows={6}
        value={block.content}
        onChange={(event) => onChange({ ...block, content: event.target.value })}
        placeholder="Paste source code here..."
        className="ds-font-mono text-xs leading-relaxed"
        spellCheck={false}
      />
    </div>
  );
}
