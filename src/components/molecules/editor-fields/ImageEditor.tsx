import { ChangeEvent, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { ImageBlockType } from "../../../data/datatypes";
import {
  Badge,
  Button,
  Callout,
  IconButton,
  Input,
  Select,
} from "../../../design/components";
import { ALLOWED_IMAGE_ACCEPT, validateImageFile } from "../../../lib/adminLib";
import { getSafeExternalUrl, isSafeStorageFilename } from "../../../lib/urlUtils";

const SIZE_OPTIONS = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
  { value: "xl", label: "X-Large" },
  { value: "full", label: "Full" },
];

export interface ImageEditorProps {
  block: ImageBlockType;
  existingImages: string[];
  stagedPreviewUrl?: string;
  onChange: (updatedBlock: ImageBlockType) => void;
  onStageImage: (file: File) => string;
  onClearStagedImage: (filename: string) => void;
}

function getImageUrlError(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("//") || trimmed.includes("..")) {
    return "Protocol-relative URLs (//) and path traversal (..) are not allowed.";
  }
  if (trimmed.startsWith("http://")) {
    return "Use https:// for external image URLs (http:// is blocked by CSP).";
  }
  if (trimmed.startsWith("https://")) {
    return getSafeExternalUrl(trimmed) ? undefined : "Invalid https:// URL.";
  }
  if (trimmed.startsWith("/")) {
    return undefined;
  }
  return isSafeStorageFilename(trimmed)
    ? undefined
    : "Use a plain filename (letters, numbers, ., _, -) or an https:// URL.";
}

export interface ArticleImageFieldsProps {
  projectId: string;
  url: string;
  caption?: string;
  size?: ImageBlockType["size"];
  showSize?: boolean;
  hint?: string;
  captionPlaceholder?: string;
  existingImages: string[];
  stagedPreviewUrl?: string;
  onUrlChange: (url: string) => void;
  onCaptionChange: (caption: string) => void;
  onSizeChange?: (size: ImageBlockType["size"]) => void;
  onStageImage: (file: File) => string;
  onClearStagedImage: (filename: string) => void;
}

/**
 * Shared image editor fields (filename input, validation, staged upload, Storage picker, caption)
 * reused by both `ImageEditor` and `HeroImageEditor`.
 */
export function ArticleImageFields({
  projectId,
  url,
  caption = "",
  size = "lg",
  showSize = true,
  hint,
  captionPlaceholder = "Figure caption displayed below the image...",
  existingImages,
  stagedPreviewUrl,
  onUrlChange,
  onCaptionChange,
  onSizeChange,
  onStageImage,
  onClearStagedImage,
}: ArticleImageFieldsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const urlError = stagedPreviewUrl ? undefined : getImageUrlError(url);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError(null);
    const filename = onStageImage(file);
    onUrlChange(filename);
  };

  const handleClearStaged = () => {
    onClearStagedImage(url);
    onUrlChange("");
  };

  const existingOptions = [
    { value: "", label: "Choose existing uploaded image..." },
    ...existingImages.map((filename) => ({ value: filename, label: filename })),
  ];

  const trimmedUrl = url.trim();
  const isExistingSelected = existingImages.includes(trimmedUrl);

  return (
    <div className="flex flex-col gap-3">
      {uploadError && (
        <Callout variant="warning" title="Image upload rejected">
          {uploadError}
        </Callout>
      )}

      <div className={showSize ? "grid grid-cols-1 sm:grid-cols-4 gap-3" : "flex flex-col gap-3"}>
        <Input
          type="text"
          label="Image Filename"
          value={url}
          error={urlError}
          onChange={(event) => {
            setUploadError(null);
            onUrlChange(event.target.value);
          }}
          placeholder="e.g. architecture.png"
          hint={hint ?? `Stored at /proj_img/${projectId}/article/<filename>`}
          containerClassName={showSize ? "sm:col-span-3" : undefined}
          className="ds-font-mono text-xs"
        />

        {showSize && onSizeChange && (
          <Select
            label="Size"
            options={SIZE_OPTIONS}
            value={size}
            containerClassName="sm:col-span-1"
            onChange={(event) =>
              onSizeChange(event.target.value as ImageBlockType["size"])
            }
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<Upload size={14} />}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload Image
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_IMAGE_ACCEPT}
          onChange={handleFileChange}
          className="hidden"
          aria-label="Choose image file to upload"
        />

        {stagedPreviewUrl && (
          <div className="inline-flex items-center gap-2 rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) px-2.5 py-1">
            <img
              src={stagedPreviewUrl}
              alt={caption || url}
              className="h-8 w-10 rounded-[var(--ds-radius-xs)] object-cover border border-(--ds-border-subtle)"
            />
            <Badge variant="warning" size="sm" dot>
              Pending upload on save
            </Badge>
            <IconButton
              icon={<X size={14} />}
              label="Remove staged image"
              onClick={handleClearStaged}
            />
          </div>
        )}
      </div>

      {existingImages.length > 0 && (
        <Select
          label="Existing Uploaded Images"
          options={existingOptions}
          value={isExistingSelected ? trimmedUrl : ""}
          onChange={(event) => {
            if (!event.target.value) return;
            setUploadError(null);
            if (stagedPreviewUrl) {
              onClearStagedImage(url);
            }
            onUrlChange(event.target.value);
          }}
          className="ds-font-mono text-xs"
        />
      )}

      <Input
        type="text"
        label="Caption (optional)"
        value={caption}
        onChange={(event) => onCaptionChange(event.target.value)}
        placeholder={captionPlaceholder}
      />
    </div>
  );
}

/**
 * Article image block editor with staged local upload (committed on article Save),
 * existing Storage image picker, MIME/size/URL validation, and live thumbnail preview.
 */
export function ImageEditor({
  block,
  existingImages,
  stagedPreviewUrl,
  onChange,
  onStageImage,
  onClearStagedImage,
}: ImageEditorProps) {
  return (
    <ArticleImageFields
      projectId={block.projectId}
      url={block.url}
      caption={block.caption}
      size={block.size ?? "lg"}
      showSize
      existingImages={existingImages}
      stagedPreviewUrl={stagedPreviewUrl}
      onUrlChange={(nextUrl) => onChange({ ...block, url: nextUrl })}
      onCaptionChange={(nextCaption) => onChange({ ...block, caption: nextCaption })}
      onSizeChange={(nextSize) => onChange({ ...block, size: nextSize })}
      onStageImage={onStageImage}
      onClearStagedImage={onClearStagedImage}
    />
  );
}
