import { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

import { BUTTON_VARIANT_CLASSES, ButtonVariant } from "./buttonVariants";

export type { ButtonVariant };
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style variant. Defaults to 'primary'. */
  variant?: ButtonVariant;
  /** Size scale using min-height so zoomed text never clips. Defaults to 'md'. */
  size?: ButtonSize;
  /** Optional surface grain intensity. Defaults to 'off'. */
  grain?: GrainLevel;
  /** Optional icon rendered before button text. */
  leadingIcon?: ReactNode;
  /** Optional icon rendered after button text. */
  trailingIcon?: ReactNode;
  /** Shows a spinner and disables activation while preserving focusability via aria-disabled. */
  isLoading?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1.5 text-xs gap-1.5",
  md: "min-h-10 px-4 py-2 text-sm gap-2",
  lg: "min-h-11 px-5 py-2.5 text-base gap-2.5",
};

/**
 * Primary editorial action button with solid crimson, e-ink, and bordered paper variants.
 */
export function Button({
  variant = "primary",
  size = "md",
  grain = "off",
  leadingIcon,
  trailingIcon,
  isLoading = false,
  disabled,
  type = "button",
  className = "",
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    grain,
    variant === "primary" ? "accent" : "surface"
  );

  const handleClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
    if (isLoading) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={isLoading ? "true" : undefined}
      aria-busy={isLoading ? "true" : undefined}
      onClick={handleClick}
      {...grainAttrs}
      className={`inline-flex items-center justify-center font-medium tracking-tight rounded-[var(--ds-radius-sm)] transition-colors duration-150 select-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-px ${BUTTON_VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${grainClass} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <Loader2 size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        leadingIcon && (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {leadingIcon}
          </span>
        )
      )}
      <span>{children}</span>
      {!isLoading && trailingIcon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {trailingIcon}
        </span>
      )}
    </button>
  );
}
