import { ReactNode, useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  /** Optional surface grain intensity. Defaults to 'off'. */
  grain?: GrainLevel;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Accessible native <dialog> modal using showModal(), top-layer backdrop,
 * overscroll containment, and progressive closedby="any" light dismiss.
 */
export function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  grain = "off",
  footer,
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(grain, "surface");

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  // Fallback light dismiss when native closedby="any" is unsupported (e.g. Safari)
  useEffect(() => {
    const el = dialogRef.current;
    if (!el || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        el.close();
      }
      pressedOutside = false;
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleClose = () => {
    const el = dialogRef.current;
    if (el) {
      el.returnValue = "";
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      {...grainAttrs}
      className={`ds-dialog ${grainClass}`}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <header className="px-5 py-4 border-b border-(--ds-border-subtle) flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          {eyebrow && (
            <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-accent-text)">
              {eyebrow}
            </span>
          )}
          <h1
            id={titleId}
            className="ds-font-serif text-xl font-semibold text-(--ds-ink-primary) m-0"
          >
            {title}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="inline-flex items-center justify-center h-8 w-8 rounded-[var(--ds-radius-sm)] text-(--ds-ink-muted) hover:text-(--ds-ink-primary) hover:bg-(--ds-bg-hover) transition-colors cursor-pointer shrink-0"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="p-5 text-sm text-(--ds-ink-secondary) leading-relaxed overflow-y-auto max-h-[65dvh]">
        {children}
      </div>

      {footer && (
        <footer className="px-5 py-3.5 border-t border-(--ds-border-subtle) bg-(--ds-bg-subtle)/50 flex items-center justify-end gap-2.5">
          {footer}
        </footer>
      )}
    </dialog>
  );
}
