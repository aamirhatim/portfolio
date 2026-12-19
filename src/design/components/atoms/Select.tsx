import { Ref, SelectHTMLAttributes, useId } from "react";
import { ChevronDown } from "lucide-react";
import { FormField } from "./FormField";
import { getFormControlClasses } from "./formControlClasses";

export interface SelectOption {
  /** Submitted option value. */
  value: string;
  /** Visible option label. */
  label: string;
  /** Prevents selection of this option. */
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Field label text (visible unless `hideLabel` is true). */
  label: string;
  /** Visually hides the label while keeping it accessible to screen readers. */
  hideLabel?: boolean;
  /** Choices rendered inside the native `<select>`. */
  options: SelectOption[];
  /** Optional monospace helper text shown beneath the field. */
  hint?: string;
  /** Optional validation error message (announced via `role="alert"`). */
  error?: string;
  /** Optional classes applied to the outer field container. */
  containerClassName?: string;
  /** Optional forwarded select ref (React 19). */
  ref?: Ref<HTMLSelectElement>;
}

/**
 * Native `<select>` styled with paper surfaces and custom chevron indicator.
 */
export function Select({
  label,
  hideLabel = false,
  options,
  hint,
  error,
  id,
  required,
  disabled,
  containerClassName = "",
  className = "",
  ref,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const describedBy =
    [error ? `${selectId}-error` : undefined, hint ? `${selectId}-hint` : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <FormField
      controlId={selectId}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={error}
      containerClassName={containerClassName}
    >
      <div className="relative">
        <select
          {...rest}
          ref={ref}
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`${getFormControlClasses(Boolean(error))} min-h-10 appearance-none pl-3 pr-9 py-2 cursor-pointer ${className}`}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-(--ds-ink-muted)"
        />
      </div>
    </FormField>
  );
}
