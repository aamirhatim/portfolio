import { memo } from "react";
import { HeroBlockType } from "../../data/datatypes";
import { ImageSkeleton } from "../../design/components";
import { useResolvedArticleImage } from "../../lib/hooks/useResolvedArticleImage";
import { ImageLightbox } from "./ImageLightbox";

export interface ArticleHeroImageProps {
  block: HeroBlockType;
  imagePreviewUrls?: Record<string, string>;
}

/**
 * Containerless full-width article hero image (max-height 500px, aspect-preserving `object-cover`,
 * small corner radius, bottom margin) with optional monospace caption and mobile lightbox.
 */
export const ArticleHeroImage = memo(function ArticleHeroImage({
  block,
  imagePreviewUrls,
}: ArticleHeroImageProps) {
  const {
    trimmedUrl,
    resolvedUrl,
    isLoading,
    isImageDownloading,
    hasImageError,
    canEnlarge,
    isLightboxOpen,
    setIsLightboxOpen,
    markLoaded,
    markError,
  } = useResolvedArticleImage({
    projectId: block.projectId,
    url: block.url,
    imagePreviewUrls,
  });

  const trimmedCaption = block.caption?.trim() ?? "";
  const altText = trimmedCaption || "Article hero image";

  const imageEl = resolvedUrl && !hasImageError ? (
    <img
      src={resolvedUrl}
      alt={altText}
      loading="eager"
      decoding="async"
      onLoad={() => markLoaded(resolvedUrl)}
      onError={() => markError(resolvedUrl)}
      className={
        isImageDownloading
          ? "absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none"
          : "w-full h-auto max-h-[500px] rounded-[var(--ds-radius-sm)] object-cover object-center block"
      }
    />
  ) : null;

  return (
    <figure className="relative m-0 w-full mb-4 flex flex-col gap-2">
      {isLoading && (
        <ImageSkeleton
          size="full"
          showCaption={Boolean(trimmedCaption)}
          embedded
        />
      )}

      {imageEl ? (
        canEnlarge ? (
          <button
            type="button"
            aria-label={trimmedCaption ? `Enlarge hero image: ${trimmedCaption}` : "Enlarge hero image"}
            aria-haspopup="dialog"
            onClick={() => setIsLightboxOpen(true)}
            className="w-full p-0 m-0 bg-transparent border-0 rounded-[var(--ds-radius-sm)] cursor-zoom-in block active:scale-[0.99] transition-transform duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-accent-solid)"
          >
            {imageEl}
          </button>
        ) : (
          imageEl
        )
      ) : !isLoading ? (
        <div className="w-full py-10 px-4 text-center rounded-[var(--ds-radius-sm)] border border-dashed border-(--ds-border-subtle) ds-font-mono text-xs text-(--ds-ink-muted)">
          {trimmedUrl ? `Hero image unavailable (${trimmedUrl})` : "No hero image selected"}
        </div>
      ) : null}

      {!isLoading && trimmedCaption && (
        <figcaption className="m-0 ds-font-mono text-[11px] uppercase tracking-[0.08em] text-(--ds-ink-muted) text-center">
          {trimmedCaption}
        </figcaption>
      )}

      {resolvedUrl && !hasImageError && (
        <ImageLightbox
          open={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          src={resolvedUrl}
          alt={altText}
          caption={trimmedCaption || undefined}
        />
      )}
    </figure>
  );
});
