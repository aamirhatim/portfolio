import { InputHTMLAttributes, useId } from "react";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
}

/**
 * Native accessible checkbox styled via CSS accent-color with progressive fallback.
 */
export function Checkbox({
  label,
  description,
  id,
  disabled,
  className = "",
  ...rest
}: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;
  const descId = description ? `${checkboxId}-desc` : undefined;

  return (
    <div className="flex items-start gap-2.5">
      <input
        id={checkboxId}
        type="checkbox"
        disabled={disabled}
        aria-describedby={descId}
        className={`ds-checkbox-native mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-(--ds-accent-solid) disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...rest}
      />
      <div className="flex flex-col gap-0.5">
        <label
          htmlFor={checkboxId}
          className={`text-sm font-medium text-(--ds-ink-primary) leading-snug ${
            disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          {label}
        </label>
        {description && (
          <p id={descId} className="text-xs text-(--ds-ink-muted) m-0">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
