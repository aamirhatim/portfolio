import { InputHTMLAttributes, Ref, useId } from "react";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Visible checkbox label. */
  label: string;
  /** Optional supporting text linked via `aria-describedby`. */
  description?: string;
  /** Optional forwarded input ref (React 19). */
  ref?: Ref<HTMLInputElement>;
}

/**
 * Native accessible checkbox styled via CSS `accent-color` with progressive fallback.
 */
export function Checkbox({
  label,
  description,
  id,
  disabled,
  className = "",
  ref,
  ...rest
}: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;
  const descId = description ? `${checkboxId}-desc` : undefined;

  return (
    <label
      htmlFor={checkboxId}
      className={`flex items-start gap-2.5 select-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <input
        {...rest}
        ref={ref}
        id={checkboxId}
        type="checkbox"
        disabled={disabled}
        aria-describedby={descId}
        className={`ds-checkbox-native mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-(--ds-accent-solid) disabled:cursor-not-allowed ${className}`}
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-(--ds-ink-primary) leading-snug">
          {label}
        </span>
        {description && (
          <span id={descId} className="text-xs text-(--ds-ink-muted)">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
