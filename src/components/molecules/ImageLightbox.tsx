import { PointerEvent, useEffect, useRef } from "react";
import { X } from "lucide-react";

export interface ImageLightboxProps {
  /** Controls modal visibility via native `showModal()` / `close()`. */
  open: boolean;
  /** Invoked when dismissed via the close button, outside tap, Escape, or back gesture. */
  onClose: () => void;
  /** Source URL of the enlarged image. */
  src: string;
  /** Accessible alt text for the enlarged image. */
  alt: string;
  /** Optional caption rendered beneath the enlarged image. */
  caption?: string;
}

function isPointInsideRect(rect: DOMRect, x: number, y: number): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

/**
 * Checks whether `(x, y)` falls inside the painted pixels of an `object-contain` `<img>`,
 * excluding transparent letterbox areas around landscape or portrait images.
 */
function isPointInsideRenderedImage(img: HTMLImageElement, x: number, y: number): boolean {
  const rect = img.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return isPointInsideRect(rect, x, y);
  }

  const naturalRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = rect.width / rect.height;
  const renderedW = boxRatio > naturalRatio ? rect.height * naturalRatio : rect.width;
  const renderedH = boxRatio > naturalRatio ? rect.height : rect.width / naturalRatio;
  const left = rect.left + (rect.width - renderedW) / 2;
  const top = rect.top + (rect.height - renderedH) / 2;

  return x >= left && x <= left + renderedW && y >= top && y <= top + renderedH;
}

/**
 * Native `<dialog>` image lightbox with a dimmed backdrop, floating safe-area
 * close button, Escape/back-gesture support, and tap-outside-image dismissal.
 */
export function ImageLightbox({
  open,
  onClose,
  src,
  alt,
  caption,
}: ImageLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const closingProgrammaticallyRef = useRef(false);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      closingProgrammaticallyRef.current = false;
      el.showModal();
    } else if (!open && el.open) {
      closingProgrammaticallyRef.current = true;
      el.close();
    }
  }, [open]);

  const handleClose = () => {
    const el = dialogRef.current;
    if (el) {
      el.returnValue = "";
    }
    if (closingProgrammaticallyRef.current) {
      closingProgrammaticallyRef.current = false;
      return;
    }
    onClose();
  };

  const isOutsideMedia = (event: PointerEvent<HTMLDialogElement>) => {
    const img = imgRef.current;
    if (img && isPointInsideRenderedImage(img, event.clientX, event.clientY)) {
      return false;
    }
    const captionEl = captionRef.current;
    if (captionEl && isPointInsideRect(captionEl.getBoundingClientRect(), event.clientX, event.clientY)) {
      return false;
    }
    return true;
  };

  // Require both press and release outside the painted image/caption so drags
  // or pinch gestures don't accidentally dismiss the lightbox.
  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedOutsideRef.current = isOutsideMedia(event);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    const shouldClose = pressedOutsideRef.current && isOutsideMedia(event);
    pressedOutsideRef.current = false;
    if (!shouldClose) return;

    const target = event.target;
    if (target instanceof Element && target.closest("button")) return;

    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      data-cursor-surface="accent"
      aria-label={caption ? `Enlarged image: ${caption}` : `Enlarged image: ${alt}`}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="ds-lightbox"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <button
        type="button"
        autoFocus
        aria-label="Close enlarged image"
        onClick={() => dialogRef.current?.close()}
        className="ds-lightbox-close fixed z-10 inline-flex items-center justify-center h-11 w-11 rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md cursor-pointer transition-colors duration-150 hover:bg-black/75 active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X size={20} strokeWidth={2} aria-hidden="true" />
      </button>

      <div className="flex flex-col items-center justify-center gap-3 w-full h-full min-h-0 min-w-0">
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className="block flex-1 w-full h-full min-h-0 min-w-0 object-contain rounded-[var(--ds-radius-xs)] select-none"
        />
        {caption && (
          <p
            ref={captionRef}
            className="ds-font-mono text-[11px] uppercase tracking-[0.08em] text-white/85 text-center m-0 shrink-0 max-w-[60ch]"
          >
            {caption}
          </p>
        )}
      </div>
    </dialog>
  );
}
