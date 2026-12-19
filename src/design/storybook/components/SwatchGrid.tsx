import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { COLOR_TOKEN_GROUPS, ColorTokenSpec } from "../../tokens/metadata";
import { Badge } from "../../components/atoms/Badge";

function SwatchTile({ token }: { token: ColorTokenSpec }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`var(${token.cssVar})`);
      setCopied(true);
      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = undefined;
        setCopied(false);
      }, 1400);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <article className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) overflow-hidden flex flex-col justify-between">
      <div>
        <div
          className="h-20 w-full border-b border-(--ds-border-subtle) relative flex items-end justify-end p-2"
          style={{ backgroundColor: `var(${token.cssVar})` }}
        >
          <span className="ds-font-mono text-[10px] px-1.5 py-0.5 rounded-[var(--ds-radius-xs)] bg-(--ds-bg-surface)/90 text-(--ds-ink-primary) border border-(--ds-border-subtle)">
            {token.contrastNote}
          </span>
        </div>

        <div className="p-3.5 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-semibold text-(--ds-ink-primary) m-0">
              {token.name}
            </h4>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? `Copied var(${token.cssVar})` : `Copy var(${token.cssVar})`}
            title={copied ? "Copied!" : `Copy var(${token.cssVar})`}
            className="w-fit inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--ds-radius-xs)] bg-(--ds-bg-subtle) hover:bg-(--ds-bg-hover) text-(--ds-ink-primary) ds-font-mono text-[11px] transition-colors cursor-pointer"
          >
            <span>{token.cssVar}</span>
            <span role="status" aria-live="polite" className="visually-hidden">
              {copied ? `Copied var(${token.cssVar})` : ""}
            </span>
            {copied ? (
              <Check size={11} aria-hidden="true" className="text-(--ds-status-success-text)" />
            ) : (
              <Copy size={11} aria-hidden="true" className="text-(--ds-ink-muted)" />
            )}
          </button>

          <div className="grid grid-cols-2 gap-1.5 ds-font-mono text-[11px] text-(--ds-ink-muted) pt-0.5">
            <span>L: {token.lightHex}</span>
            <span>D: {token.darkHex}</span>
          </div>

          <p className="text-xs text-(--ds-ink-secondary) m-0 leading-relaxed">
            {token.usage}
          </p>
        </div>
      </div>
    </article>
  );
}

/**
 * Interactive color swatch grid displaying live theme-resolved tokens, Light/Dark hex pairs, and contrast ratios.
 */
export function SwatchGrid() {
  return (
    <div className="flex flex-col gap-8">
      {COLOR_TOKEN_GROUPS.map((group) => (
        <div key={group.id} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
                {group.title}
              </h3>
              <p className="text-xs text-(--ds-ink-muted) m-0 mt-0.5">
                {group.description}
              </p>
            </div>
            <Badge variant="outline" size="sm">
              {group.tokens.length} tokens
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {group.tokens.map((token) => (
              <SwatchTile key={token.cssVar} token={token} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
