const LOGO_PATH =
  "M511.73,311.65c0-1.17-.12-2.31-.29-3.43V22.7c0-12.24-9.92-22.16-22.16-22.16s-22.16,9.92-22.16,22.16v266.79h-188.96V22.7c0-11.47-8.72-20.91-19.9-22.05-.75-.08-1.5-.11-2.27-.11H22.72c-12.24,0-22.16,9.92-22.16,22.16v285.52c-.17,1.12-.29,2.26-.29,3.43s.12,2.31.29,3.43v174.18c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-155.45h188.96v155.45c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-155.45h188.96v155.45c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-174.18c.17-1.12.29-2.26.29-3.43h0ZM219.19,139.63c0,44.25-35.87,80.12-80.12,80.12s-80.12-35.87-80.12-80.12,35.87-80.12,80.12-80.12,80.12,35.87,80.12,80.12Z";

// Outer circle centered on the 512x512 glyph (256, 256) so the AH mark occupies 54% of diameter.
const CIRCLE_PATH =
  "M256,-218.074A474.074,474.074,0,1,0,256,730.074A474.074,474.074,0,1,0,256,-218.074Z";

const CUTOUT_MARK_PATH = `${CIRCLE_PATH}${LOGO_PATH}`;

export interface LogoCircleMarkProps {
  sizeClassName?: string;
  label?: string;
  className?: string;
  groupHoverClassName?: string;
}

/**
 * Circular AH cutout logo mark rendered with a single inline SVG `evenodd` path
 * so the transparent cutout works identically across desktop Blink and mobile WebKit
 * (avoids iOS Safari bugs with `mask: url(#id)` on HTML elements).
 */
export function LogoCircleMark({
  sizeClassName = "h-[0.78em] w-[0.78em]",
  label,
  className = "",
  groupHoverClassName = "group-hover/masthead:rotate-0 hover:rotate-0",
}: LogoCircleMarkProps) {
  return (
    <svg
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      viewBox="-218.074 -218.074 948.148 948.148"
      className={`relative inline-block shrink-0 rotate-[15deg] ${groupHoverClassName} motion-safe:transition-[rotate] motion-safe:duration-300 motion-safe:ease-[var(--ds-ease-out)] ${sizeClassName} ${className}`}
    >
      <path
        fill="var(--ds-raw-bg-surface-light)"
        fillRule="evenodd"
        d={CUTOUT_MARK_PATH}
      />
    </svg>
  );
}
