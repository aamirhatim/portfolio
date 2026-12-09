import { InputHTMLAttributes, useId } from "react";

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  label: string;
  description?: string;
}

/**
 * Accessible binary toggle switch built on native checkbox + role="switch" and editorial crimson styling.
 */
export function Switch({
  label,
  description,
  id,
  disabled,
  className = "",
  ...rest
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descId = description ? `${switchId}-desc` : undefined;

  return (
    <div className="flex items-center justify-between gap-4 min-h-9">
      <div className="flex flex-col gap-0.5">
        <label
          htmlFor={switchId}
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
      <input
        id={switchId}
        type="checkbox"
        role="switch"
        disabled={disabled}
        aria-describedby={descId}
        className={`ds-switch-input ${className}`}
        {...rest}
      />
    </div>
  );
}
