import { TextareaHTMLAttributes, useId } from "react";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

/**
 * Accessible multi-line editorial textarea matching Input styling and ARIA bindings.
 */
export function Textarea({
  label,
  hint,
  error,
  id,
  required,
  disabled,
  rows = 3,
  containerClassName = "",
  className = "",
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const hintId = hint ? `${textareaId}-hint` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      <label
        htmlFor={textareaId}
        className="text-sm font-medium text-(--ds-ink-primary) flex items-center gap-1"
      >
        <span>{label}</span>
        {required && (
          <span className="text-(--ds-accent-text)" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        disabled={disabled}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-[var(--ds-radius-sm)] border bg-(--ds-bg-surface) px-3 py-2 text-sm text-(--ds-ink-primary) placeholder:text-(--ds-ink-muted) transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed ${
          error
            ? "border-(--ds-status-error)"
            : "border-(--ds-border-strong) hover:border-(--ds-ink-primary)"
        } ${className}`}
        {...rest}
      />

      {error && (
        <p id={errorId} className="text-xs text-(--ds-status-error) m-0">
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
