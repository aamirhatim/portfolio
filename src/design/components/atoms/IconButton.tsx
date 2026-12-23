import { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { Loader2 } from "lucide-react";
import { BUTTON_VARIANT_CLASSES, ButtonVariant } from "./buttonVariants";

export type IconButtonSize = "sm" | "md";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Icon rendered inside the square action button. */
  icon: ReactNode;
  /** Accessible name applied to both `aria-label` and baseline `title` tooltip. */
  label: string;
  /** Visual style variant matching `Button`. Defaults to `"ghost"`. */
  variant?: ButtonVariant;
  /** Touch-safe minimum square dimensions. Defaults to `"sm"`. */
  size?: IconButtonSize;
  /** Optional toggle state exposed via `aria-pressed` only when provided. */
  pressed?: boolean;
  /** Shows a spinner and keeps the button focusable via `aria-disabled`. */
  isLoading?: boolean;
  /** Optional forwarded button ref (React 19). */
  ref?: Ref<HTMLButtonElement>;
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "min-h-8 min-w-8 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 p-1.5",
  md: "min-h-10 min-w-10 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 p-2",
};

/**
 * Compact icon-only action button enforcing accessible labels, >=32px desktop targets,
 * and >=44px touch targets on coarse pointers.
 */
export function IconButton({
  icon,
  label,
  variant = "ghost",
  size = "sm",
  pressed,
  isLoading = false,
  disabled,
  type = "button",
  className = "",
  onClick,
  ref,
  ...rest
}: IconButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isLoading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-disabled={isLoading || disabled ? "true" : undefined}
      aria-busy={isLoading ? "true" : undefined}
      onClick={handleClick}
      className={`inline-flex shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] transition-colors duration-150 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:opacity-65 aria-disabled:cursor-progress active:translate-y-px motion-reduce:active:translate-y-0 ${BUTTON_VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {isLoading ? (
        <Loader2
          size={15}
          className="animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : (
        <span className="inline-flex items-center justify-center" aria-hidden="true">
          {icon}
        </span>
      )}
    </button>
  );
}
