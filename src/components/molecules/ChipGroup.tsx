import Chip from "../atoms/Chip";

/**
 * Props for the ChipGroup component.
 */
export interface ChipGroupProps {
    /** List of string tags/keywords to render as Chips. */
    list: string[];
    /** Sizing configuration passed down to each Chip. */
    size?: 'sm' | 'md' | 'lg';
    /** Optional additional class names for layout customization */
    className?: string;
    /** Optional CSS class overrides for individual Chips */
    chipClasses?: string;
}

/**
 * Renders a wrapped grid layout containing a group of Chips.
 */
export default function ChipGroup({ list, size = "sm", className = "", chipClasses }: ChipGroupProps) {
    const gapSize = size === "lg" ? "gap-3" : "gap-1";

    return (
        <div className={`chip-group flex flex-wrap ${gapSize} ${className}`.trim()}>
            {list.map((s, idx) => (
                <Chip key={idx} text={s} size={size} classes={chipClasses} />
            ))}
        </div>
    );
}