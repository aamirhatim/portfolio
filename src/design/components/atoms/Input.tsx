import { InputHTMLAttributes, ReactNode, Ref, useId } from "react";
import { FormField } from "./FormField";
import { getFormControlClasses } from "./formControlClasses";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Field label text (visible unless `hideLabel` is true). */
  label: string;
  /** Visually hides the label while keeping it accessible to screen readers. */
  hideLabel?: boolean;
  /** Optional monospace helper text shown beneath the field. */
  hint?: string;
  /** Optional validation error message (announced via `role="alert"`). */
  error?: string;
  /** Optional decorative icon inside the left edge. */
  leadingIcon?: ReactNode;
  /** Optional interactive slot (e.g. password toggle, clear button) inside the right edge. */
  trailingSlot?: ReactNode;
  /** Optional font-size utility overriding the default `"text-sm"` (avoids Tailwind v4 rule-order conflicts). */
  textSizeClassName?: string;
  /** Optional classes applied to the outer field container. */
  containerClassName?: string;
  /** Optional forwarded input ref (React 19). */
  ref?: Ref<HTMLInputElement>;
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
  textSizeClassName = "text-sm",
  containerClassName = "",
  className = "",
  ref,
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy =
    [error ? `${inputId}-error` : undefined, hint ? `${inputId}-hint` : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <FormField
      controlId={inputId}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={error}
      containerClassName={containerClassName}
    >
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
          {...rest}
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`${getFormControlClasses(Boolean(error), textSizeClassName)} min-h-10 py-2 ${
            leadingIcon ? "pl-9" : "pl-3"
          } ${trailingSlot ? "pr-12" : "pr-3"} ${className}`}
        />
        {trailingSlot && (
          <span className="absolute right-1.5 inline-flex items-center">
            {trailingSlot}
          </span>
        )}
      </div>
    </FormField>
  );
}
