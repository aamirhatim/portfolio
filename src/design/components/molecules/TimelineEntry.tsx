import { Badge } from "../atoms/Badge";

export interface TimelineEntryProps {
  period: string;
  role: string;
  organization: string;
  location?: string;
  current?: boolean;
  summary: string;
  tags?: string[];
}

/**
 * Editorial career/resume entry row pairing monospace dates with serif role titles.
 */
export function TimelineEntry({
  period,
  role,
  organization,
  location,
  current = false,
  summary,
  tags = [],
}: TimelineEntryProps) {
  return (
    <article className="py-4 border-b border-(--ds-border-subtle) last:border-b-0 grid grid-cols-1 md:grid-cols-[12rem_1fr] gap-2 md:gap-6">
      <div className="flex flex-col gap-1.5">
        <span className="ds-font-mono ds-tabular text-xs text-(--ds-ink-muted)">
          {period}
        </span>
        {current && (
          <div className="w-fit">
            <Badge variant="accent" size="sm" dot>
              Current
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            {role}
          </h4>
          <span className="ds-font-mono text-xs text-(--ds-ink-muted)">
            {organization}
            {location ? ` · ${location}` : ""}
          </span>
        </div>

        <p className="text-sm text-(--ds-ink-secondary) m-0 leading-relaxed">
          {summary}
        </p>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {tags.map((tag) => (
              <Badge key={tag} variant="outline" size="sm">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
