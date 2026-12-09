import { SelectHTMLAttributes, useId } from "react";
import { ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  hint?: string;
  error?: string;
  containerClassName?: string;
}

/**
 * Native <select> styled with paper surfaces and custom chevron indicator.
 */
export function Select({
  label,
  options,
  hint,
  error,
  id,
  required,
  disabled,
  containerClassName = "",
  className = "",
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      <label
        htmlFor={selectId}
        className="text-sm font-medium text-(--ds-ink-primary) flex items-center gap-1"
      >
        <span>{label}</span>
        {required && (
          <span className="text-(--ds-accent-text)" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <select
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-10 appearance-none rounded-[var(--ds-radius-sm)] border bg-(--ds-bg-surface) pl-3 pr-9 py-2 text-sm text-(--ds-ink-primary) transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
            error
              ? "border-(--ds-status-error)"
              : "border-(--ds-border-strong) hover:border-(--ds-ink-primary)"
          } ${className}`}
          {...rest}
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
