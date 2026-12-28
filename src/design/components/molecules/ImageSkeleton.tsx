import { Image as ImageIcon } from "lucide-react";
import { Skeleton, SkeletonSurface } from "../atoms/Skeleton";

export type ImageSkeletonSize = "sm" | "md" | "lg" | "xl" | "full";

const SIZE_CLASSES: Record<ImageSkeletonSize, string> = {
  sm: "max-w-[140px]",
  md: "max-w-[280px]",
  lg: "max-w-[440px]",
  xl: "max-w-[560px]",
  full: "w-full",
};

const ASPECT_CLASSES: Record<ImageSkeletonSize, string> = {
  sm: "aspect-square",
  md: "aspect-[4/3]",
  lg: "aspect-[16/9]",
  xl: "aspect-[16/9]",
  full: "aspect-[16/9] max-h-[500px]",
};

export interface ImageSkeletonProps {
  size?: ImageSkeletonSize;
  showCaption?: boolean;
  /** Render bare frame without the outer archival figure box (when nested inside an existing figure). */
  embedded?: boolean;
  surface?: SkeletonSurface;
  className?: string;
}

/**
 * Editorial figure skeleton matching ArticleImageBlock geometry 1-to-1 while Storage URLs
 * and image bitmaps load.
 */
export function ImageSkeleton({
  size = "lg",
  showCaption = true,
  embedded = false,
  surface = "paper",
  className = "",
}: ImageSkeletonProps) {
  const widthClass = SIZE_CLASSES[size];
  const aspectClass = ASPECT_CLASSES[size];
  const iconColor =
    surface === "accent"
      ? "text-(--ds-on-accent-muted)"
      : "text-(--ds-ink-muted)/40";

  const frame = (
    <div
      className={`relative w-full ${widthClass} ${aspectClass} overflow-hidden rounded-[var(--ds-radius-xs)] border ${
        surface === "accent"
          ? "border-(--ds-on-accent-rule)"
          : "border-(--ds-border-subtle)"
      }`}
    >
      <Skeleton
        surface={surface}
        variant="block"
        className="h-full! w-full! rounded-none!"
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <ImageIcon
          size={size === "sm" ? 20 : 28}
          strokeWidth={1.5}
          aria-hidden="true"
          className={iconColor}
        />
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div aria-hidden="true" className={`w-full flex flex-col items-center gap-3 ${className}`}>
        {frame}
        {showCaption && (
          <Skeleton surface={surface} variant="text" className="h-3! w-48! max-w-[70%]" />
        )}
      </div>
    );
  }

  return (
    <figure
      aria-hidden="true"
      className={`m-0 rounded-[var(--ds-radius-md)] border p-3 sm:p-4 flex flex-col items-center gap-3 w-full ${
        surface === "accent"
          ? "border-(--ds-on-accent-rule) bg-(--ds-raw-bg-canvas-dark)/15"
          : "border-(--ds-border-subtle) bg-(--ds-bg-subtle)/40"
      } ${className}`}
    >
      {frame}
      {showCaption && (
        <Skeleton surface={surface} variant="text" className="!h-3 !w-48 max-w-[70%]" />
      )}
    </figure>
  );
}
