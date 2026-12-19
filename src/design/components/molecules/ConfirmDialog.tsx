import { ReactNode, useEffect, useRef } from "react";
import { Button } from "../atoms/Button";
import { Dialog } from "./Dialog";

export interface ConfirmDialogProps {
  /** Controls modal visibility. */
  open: boolean;
  /** Concise confirmation heading. */
  title: string;
  /** Explanatory body copy. */
  description: ReactNode;
  /** Optional eyebrow stamp above the title. */
  eyebrow?: string;
  /** Primary action button text. Defaults to `"Confirm"`. */
  confirmLabel?: string;
  /** Secondary dismiss button text. Defaults to `"Cancel"`. */
  cancelLabel?: string;
  /** Uses destructive styling and focuses Cancel by default to prevent accidental submits. */
  destructive?: boolean;
  /** Disables dismissal and shows a spinner on Confirm while an async action runs. */
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation modal built on the native `<Dialog>` primitive to replace `window.confirm()`.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  eyebrow = "Confirmation",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && destructive) {
      cancelBtnRef.current?.focus();
    }
  }, [open, destructive]);

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      eyebrow={eyebrow}
      title={title}
      disableDismiss={isLoading}
      footer={
        <>
          <Button
            ref={cancelBtnRef}
            variant="secondary"
            disabled={isLoading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "destructive" : "primary"}
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="ds-font-sans text-sm leading-relaxed text-(--ds-ink-secondary)">
        {description}
      </div>
    </Dialog>
  );
}
