import { ReactNode } from "react";

export interface FormFieldProps {
  /** Associated HTML control ID (matching `id` on input/select/textarea). */
  controlId: string;
  /** Visible or screen-reader-only field label. */
  label: string;
  /** Visually hides the label while keeping it accessible to assistive tech. */
  hideLabel?: boolean;
  /** Marks the field as required with a visual asterisk. */
  required?: boolean;
  /** Optional monospace helper text linked via `aria-describedby`. */
  hint?: string;
  /** Optional validation error message announced via `role="alert"`. */
  error?: string;
  /** Optional wrapper classes. */
  containerClassName?: string;
  children: ReactNode;
}

/**
 * Shared accessible label, required marker, error alert, and hint wrapper for
 * `Input`, `Select`, and `Textarea`.
 */
export function FormField({
  controlId,
  label,
  hideLabel = false,
  required = false,
  hint,
  error,
  containerClassName = "",
  children,
}: FormFieldProps) {
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      <label
        htmlFor={controlId}
        className={
          hideLabel
            ? "visually-hidden"
            : "text-sm font-medium text-(--ds-ink-primary) flex items-center gap-1"
        }
      >
        <span>{label}</span>
        {required && (
          <span className="text-(--ds-accent-text)" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children}

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-(--ds-status-error-text) m-0">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="ds-font-mono text-xs text-(--ds-ink-muted) m-0">
          {hint}
        </p>
      )}
    </div>
  );
}
