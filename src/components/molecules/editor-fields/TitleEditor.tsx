import { TitleBlockType } from "../../../data/datatypes";
import { Input, Select } from "../../../design/components";

const HEADING_OPTIONS = [
  { value: "2", label: "H2" },
  { value: "3", label: "H3" },
  { value: "4", label: "H4" },
];

export interface TitleEditorProps {
  block: TitleBlockType;
  onChange: (updatedBlock: TitleBlockType) => void;
}

/**
 * Heading block editor mapping UI levels (H2/H3/H4) to stored schema levels (0/1/2).
 * Unknown stored levels display as H4 to match `ArticleBlockRenderer`'s fallback.
 */
export function TitleEditor({ block, onChange }: TitleEditorProps) {
  const levelVal = block.level === 0 ? "2" : block.level === 1 ? "3" : "4";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
      <Select
        label="Level"
        options={HEADING_OPTIONS}
        value={levelVal}
        containerClassName="sm:col-span-1"
        onChange={(event) => {
          const val = Number(event.target.value);
          const mappedLevel: TitleBlockType["level"] = val === 3 ? 1 : val === 4 ? 2 : 0;
          onChange({ ...block, level: mappedLevel });
        }}
      />
      <Input
        type="text"
        label="Heading Text"
        value={block.content}
        onChange={(event) => onChange({ ...block, content: event.target.value })}
        placeholder="Enter heading title..."
        containerClassName="sm:col-span-3"
        className="font-medium"
      />
    </div>
  );
}
