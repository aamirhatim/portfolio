import { InputHTMLAttributes, ReactNode, useId } from "react";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailingSlot?: ReactNode;
  containerClassName?: string;
}

/**
 * Accessible text input with explicit label association, monospace hint, and inline validation feedback.
 */
export function Input({
  label,
  hideLabel = false,
  hint,
  error,
  leadingIcon,
  trailingSlot,
  id,
  required,
  disabled,
  containerClassName = "",
  className = "",
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      <label
        htmlFor={inputId}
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

      <div className="relative flex items-center">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 text-(--ds-ink-muted) inline-flex items-center"
          >
            {leadingIcon}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-10 rounded-[var(--ds-radius-sm)] border bg-(--ds-bg-surface) text-sm text-(--ds-ink-primary) placeholder:text-(--ds-ink-muted) transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed ${
            leadingIcon ? "pl-9" : "pl-3"
          } ${trailingSlot ? "pr-10" : "pr-3"} py-2 ${
            error
              ? "border-(--ds-status-error)"
              : "border-(--ds-border-strong) hover:border-(--ds-ink-primary)"
          } ${className}`}
          {...rest}
        />
        {trailingSlot && (
          <span className="absolute right-1.5 inline-flex items-center">
            {trailingSlot}
          </span>
        )}
      </div>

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
