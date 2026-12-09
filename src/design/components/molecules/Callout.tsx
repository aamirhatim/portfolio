import { ReactNode } from "react";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Info,
  OctagonAlert,
} from "lucide-react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

export type CalloutVariant = "editorial" | "info" | "success" | "warning" | "error";

export interface CalloutProps {
  variant?: CalloutVariant;
  /** Optional surface grain intensity. Defaults to 'off'. */
  grain?: GrainLevel;
  title: string;
  children: ReactNode;
  className?: string;
}

const VARIANT_CONFIG: Record<
  CalloutVariant,
  { container: string; iconColor: string; label: string; Icon: typeof Info }
> = {
  editorial: {
    container:
      "bg-(--ds-bg-surface) border-(--ds-border-subtle) border-l-(--ds-accent-solid)",
    iconColor: "text-(--ds-accent-text)",
    label: "Editor's Note",
    Icon: Bookmark,
  },
  info: {
    container:
      "bg-(--ds-status-info-soft) border-(--ds-status-info)/40 border-l-(--ds-status-info)",
    iconColor: "text-(--ds-status-info-text)",
    label: "Info",
    Icon: Info,
  },
  success: {
    container:
      "bg-(--ds-status-success-soft) border-(--ds-status-success)/40 border-l-(--ds-status-success)",
    iconColor: "text-(--ds-status-success-text)",
    label: "Verified",
    Icon: CheckCircle2,
  },
  warning: {
    container:
      "bg-(--ds-status-warning-soft) border-(--ds-status-warning)/40 border-l-(--ds-status-warning)",
    iconColor: "text-(--ds-status-warning-text)",
    label: "Notice",
    Icon: AlertTriangle,
  },
  error: {
    container:
      "bg-(--ds-status-error-soft) border-(--ds-status-error)/40 border-l-(--ds-status-error)",
    iconColor: "text-(--ds-status-error-text)",
    label: "Alert",
    Icon: OctagonAlert,
  },
};

/**
 * Editorial and semantic status callout pairing thick left rule, icon, and structured text.
 */
export function Callout({
  variant = "editorial",
  grain = "off",
  title,
  children,
  className = "",
}: CalloutProps) {
  const { container, iconColor, Icon } = VARIANT_CONFIG[variant];
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(grain, "surface");

  return (
    <aside
      {...grainAttrs}
      className={`rounded-[var(--ds-radius-sm)] border border-l-4 px-4 py-3.5 flex items-start gap-3 ${container} ${grainClass} ${className}`}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className={`mt-0.5 shrink-0 ${iconColor}`}
      />
      <div className="flex flex-col gap-1 min-w-0">
        <p className="text-sm font-semibold text-(--ds-ink-primary) m-0">
          {title}
        </p>
        <div className="text-sm text-(--ds-ink-secondary) leading-relaxed">
          {children}
        </div>
      </div>
    </aside>
  );
}
