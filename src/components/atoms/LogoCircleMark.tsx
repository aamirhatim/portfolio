import { useId } from "react";

const LOGO_PATH =
  "M511.73,311.65c0-1.17-.12-2.31-.29-3.43V22.7c0-12.24-9.92-22.16-22.16-22.16s-22.16,9.92-22.16,22.16v266.79h-188.96V22.7c0-11.47-8.72-20.91-19.9-22.05-.75-.08-1.5-.11-2.27-.11H22.72c-12.24,0-22.16,9.92-22.16,22.16v285.52c-.17,1.12-.29,2.26-.29,3.43s.12,2.31.29,3.43v174.18c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-155.45h188.96v155.45c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-155.45h188.96v155.45c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-174.18c.17-1.12.29-2.26.29-3.43h0ZM219.19,139.63c0,44.25-35.87,80.12-80.12,80.12s-80.12-35.87-80.12-80.12,35.87-80.12,80.12-80.12,80.12,35.87,80.12,80.12Z";

export interface LogoCircleMarkProps {
  sizeClassName?: string;
  label?: string;
  className?: string;
  groupHoverClassName?: string;
}

/**
 * Circular AH cutout logo mark with red paper grain and zero wrapper shadow or tint,
 * keeping its bounding box completely transparent on vermilion surfaces.
 */
export function LogoCircleMark({
  sizeClassName = "h-[0.78em] w-[0.78em]",
  label,
  className = "",
  groupHoverClassName = "group-hover/masthead:rotate-0 hover:rotate-0",
}: LogoCircleMarkProps) {
  const maskId = useId();

  return (
    <>
      <svg
        aria-hidden="true"
        className="absolute w-0 h-0 overflow-hidden pointer-events-none"
      >
        <defs>
          <mask id={maskId} maskContentUnits="objectBoundingBox">
            <rect width="1" height="1" fill="white" />
            <g transform="translate(0.23, 0.23) scale(0.0010546875)">
              <path d={LOGO_PATH} fill="black" />
            </g>
          </mask>
        </defs>
      </svg>

      <span
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className={`relative inline-block shrink-0 rounded-full bg-(--ds-raw-bg-surface-light) ds-paper-grain-red rotate-[15deg] ${groupHoverClassName} motion-safe:transition-[rotate] motion-safe:duration-300 motion-safe:ease-[var(--ds-ease-out)] ${sizeClassName} ${className}`}
        style={{
          mask: `url(#${maskId})`,
          WebkitMask: `url(#${maskId})`,
        }}
      />
    </>
  );
}
