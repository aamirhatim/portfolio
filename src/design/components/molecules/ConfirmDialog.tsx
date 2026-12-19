import { ReactNode } from "react";
import { Button } from "../atoms/Button";
import { Dialog } from "./Dialog";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  eyebrow?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation modal built on the native <Dialog> primitive to replace window.confirm().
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
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      eyebrow={eyebrow}
      title={title}
      footer={
        <>
          <Button variant="secondary" disabled={isLoading} onClick={onCancel}>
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
