import { ReactNode, useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";
import { IconButton } from "../atoms/IconButton";

export interface DialogProps {
  /** Controls modal visibility via native `showModal()` / `close()`. */
  open: boolean;
  /** Invoked once when dismissed by the user (Escape, light dismiss, or close button). */
  onClose: () => void;
  /** Modal heading rendered as semantic `<h2>` to avoid duplicate page `<h1>` landmarks. */
  title: string;
  /** Optional uppercase monospace eyebrow displayed above the title. */
  eyebrow?: string;
  /** Hides the visible header bar and divider while keeping a visually hidden heading and close button. */
  hideHeader?: boolean;
  /** Optional controls rendered immediately to the left of the close button when `hideHeader` is true. */
  headerActions?: ReactNode;
  /** Optional surface grain intensity. Defaults to `"off"`. */
  grain?: GrainLevel;
  /** Prevents Escape, backdrop click, and close button dismissal (e.g. while saving). */
  disableDismiss?: boolean;
  /** Optional action bar rendered at the bottom of the dialog. */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Accessible native `<dialog>` modal using `showModal()`, top-layer backdrop,
 * overscroll containment, and progressive `closedby="any"` light dismiss.
 */
export function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  hideHeader = false,
  headerActions,
  grain = "off",
  disableDismiss = false,
  footer,
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingProgrammaticallyRef = useRef(false);
  const disableDismissRef = useRef(disableDismiss);
  const titleId = useId();
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(grain, "surface");

  useEffect(() => {
    disableDismissRef.current = disableDismiss;
  }, [disableDismiss]);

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
      if (!disableDismissRef.current && pressedOutside && isOutside(e)) {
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
    if (closingProgrammaticallyRef.current) {
      closingProgrammaticallyRef.current = false;
      return;
    }
    onClose();
  };

  const closeButton = (
    <IconButton
      icon={<X size={18} />}
      label="Close dialog"
      disabled={disableDismiss}
      onClick={() => dialogRef.current?.close()}
      className="[@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
    />
  );

  return (
    <dialog
      ref={dialogRef}
      data-cursor-surface="paper"
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (disableDismiss) {
          event.preventDefault();
        }
      }}
      onClose={handleClose}
      {...grainAttrs}
      className={`ds-dialog ${grainClass}`}
      {...({ closedby: disableDismiss ? "none" : "any" } as Record<string, string>)}
    >
      {hideHeader ? (
        <>
          <h2 id={titleId} className="visually-hidden">
            {title}
          </h2>
          <div className="flex items-center justify-end gap-2 px-3 pt-3 -mb-3 shrink-0">
            {headerActions}
            {closeButton}
          </div>
        </>
      ) : (
        <header className="px-5 py-4 border-b border-(--ds-border-subtle) flex items-start justify-between gap-4 shrink-0">
          <div className="flex flex-col gap-0.5">
            {eyebrow && (
              <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-accent-text)">
                {eyebrow}
              </span>
            )}
            <h2
              id={titleId}
              className="ds-font-serif text-xl font-semibold text-(--ds-ink-primary) m-0"
            >
              {title}
            </h2>
          </div>
          {closeButton}
        </header>
      )}

      <div className="flex-1 min-h-0 p-5 text-sm text-(--ds-ink-secondary) leading-relaxed overflow-y-auto">
        {children}
      </div>

      {footer && (
        <footer className="shrink-0 px-5 py-3.5 border-t border-(--ds-border-subtle) bg-(--ds-bg-subtle)/50 flex items-center justify-end gap-2.5">
          {footer}
        </footer>
      )}
    </dialog>
  );
}
