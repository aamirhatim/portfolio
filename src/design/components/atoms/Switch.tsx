import { InputHTMLAttributes, Ref, useId } from "react";

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  /** Visible switch label. */
  label: string;
  /** Optional supporting text linked via `aria-describedby`. */
  description?: string;
  /** Optional forwarded input ref (React 19). */
  ref?: Ref<HTMLInputElement>;
}

/**
 * Accessible binary toggle switch built on native checkbox + `role="switch"`.
 * Wraps the entire row in `<label>` so the label, gap, and track are all clickable.
 */
export function Switch({
  label,
  description,
  id,
  disabled,
  className = "",
  ref,
  ...rest
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descId = description ? `${switchId}-desc` : undefined;

  return (
    <label
      htmlFor={switchId}
      className={`flex items-center justify-between gap-4 min-h-9 select-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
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
      <input
        {...rest}
        ref={ref}
        id={switchId}
        type="checkbox"
        role="switch"
        disabled={disabled}
        aria-describedby={descId}
        className={`ds-switch-input ${className}`}
      />
    </label>
  );
}
