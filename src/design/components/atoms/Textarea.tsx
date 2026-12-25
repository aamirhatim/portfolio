import { Ref, TextareaHTMLAttributes, useId } from "react";
import { FormField } from "./FormField";
import { getFormControlClasses } from "./formControlClasses";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Field label text (visible unless `hideLabel` is true). */
  label: string;
  /** Visually hides the label while keeping it accessible to screen readers. */
  hideLabel?: boolean;
  /** Optional monospace helper text shown beneath the field. */
  hint?: string;
  /** Optional validation error message (announced via `role="alert"`). */
  error?: string;
  /** Optional font-size utility overriding the default `"text-sm"` (avoids Tailwind v4 rule-order conflicts). */
  textSizeClassName?: string;
  /** Optional classes applied to the outer field container. */
  containerClassName?: string;
  /** Optional forwarded textarea ref (React 19). */
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * Accessible multi-line editorial textarea matching `Input` styling and ARIA bindings.
 */
export function Textarea({
  label,
  hideLabel = false,
  hint,
  error,
  id,
  required,
  disabled,
  rows = 3,
  textSizeClassName = "text-sm",
  containerClassName = "",
  className = "",
  ref,
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const describedBy =
    [error ? `${textareaId}-error` : undefined, hint ? `${textareaId}-hint` : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <FormField
      controlId={textareaId}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={error}
      containerClassName={containerClassName}
    >
      <textarea
        {...rest}
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        disabled={disabled}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`${getFormControlClasses(Boolean(error), textSizeClassName)} px-3 py-2 ${className}`}
      />
    </FormField>
  );
}
