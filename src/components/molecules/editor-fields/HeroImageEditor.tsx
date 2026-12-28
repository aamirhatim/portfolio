import { HeroBlockType } from "../../../data/datatypes";
import { ArticleImageFields } from "./ImageEditor";

export interface HeroImageEditorProps {
  block: HeroBlockType;
  existingImages: string[];
  stagedPreviewUrl?: string;
  onChange: (updatedBlock: HeroBlockType) => void;
  onStageImage: (file: File) => string;
  onClearStagedImage: (filename: string) => void;
}

/**
 * Editor for the pinned top-of-article hero image block, reusing the same upload/picker
 * structure as `ImageEditor` without the size selector.
 */
export function HeroImageEditor({
  block,
  existingImages,
  stagedPreviewUrl,
  onChange,
  onStageImage,
  onClearStagedImage,
}: HeroImageEditorProps) {
  return (
    <ArticleImageFields
      projectId={block.projectId}
      url={block.url}
      caption={block.caption}
      showSize={false}
      hint={`Pinned first · spans full body width (max height 500px) · /proj_img/${block.projectId}/article/<filename>`}
      captionPlaceholder="Optional caption displayed below the hero image..."
      existingImages={existingImages}
      stagedPreviewUrl={stagedPreviewUrl}
      onUrlChange={(nextUrl) => onChange({ ...block, url: nextUrl })}
      onCaptionChange={(nextCaption) => onChange({ ...block, caption: nextCaption })}
      onStageImage={onStageImage}
      onClearStagedImage={onClearStagedImage}
    />
  );
}
