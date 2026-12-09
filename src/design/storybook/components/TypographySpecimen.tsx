import { TYPE_SCALE_SPECS } from "../../tokens/metadata";
import { ActionLink } from "../../components/atoms/ActionLink";
import { InlineCode } from "../../components/atoms/CodeBlock";
import { Table } from "../../components/molecules/Table";

/**
 * Showcases the Newsreader + Instrument Sans + IBM Plex Mono typography pairing and fluid clamp() scale.
 */
export function TypographySpecimen() {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Editorial Prose & Pull Quote */}
        <div className="lg:col-span-7 rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-(--ds-border-subtle)">
            <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-accent-text)">
              Editorial Pairing // Newsreader + Instrument Sans + IBM Plex Mono
            </span>
            <span className="ds-font-mono ds-tabular text-[11px] text-(--ds-ink-muted)">
              65ch measure
            </span>
          </div>

          <h3 className="ds-font-serif text-[length:var(--ds-text-h1)] font-semibold text-(--ds-ink-primary) m-0 leading-[1.1]">
            Crafted like archival print, engineered for interactive screens.
          </h3>

          <p className="ds-font-serif text-[length:var(--ds-text-lead)] text-(--ds-ink-secondary) m-0 leading-relaxed ds-prose-width">
            Long-form project articles pair optical-size <InlineCode>Newsreader</InlineCode>{" "}
            prose with crisp <InlineCode>Instrument Sans</InlineCode> interface controls
            and <ActionLink href="#atoms">inline crimson links</ActionLink> that remain
            calm across extended reading sessions.
          </p>

          <blockquote className="m-0 pl-4 border-l-3 border-(--ds-accent-solid) ds-font-serif italic text-lg text-(--ds-ink-primary) leading-relaxed">
            “Avoid harsh pure black; lean on warm carbon ink, unhurried measure, and
            selective crimson punctuation.”
          </blockquote>

          <p className="text-sm text-(--ds-ink-secondary) m-0 leading-relaxed ds-prose-width">
            UI metadata, dates, tabular metrics (<span className="ds-font-mono ds-tabular">01 / 04 / 2026</span>),
            and technical specifications render in <InlineCode>IBM Plex Mono</InlineCode>{" "}
            to cleanly separate editorial voice from system telemetry.
          </p>
        </div>

        {/* Live Type Hierarchy Stack */}
        <div className="lg:col-span-5 rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-6 flex flex-col gap-4">
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-ink-muted)">
            Live Scale Preview
          </span>

          <div className="flex flex-col divide-y divide-(--ds-border-subtle)">
            {TYPE_SCALE_SPECS.map((item) => (
              <div key={item.role} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 ds-font-mono text-[11px] text-(--ds-ink-muted)">
                  <span className="text-(--ds-accent-text)">{item.role}</span>
                  <span>{item.fontName}</span>
                </div>
                <div
                  style={{
                    fontFamily: `var(${item.fontVar})`,
                    fontSize: `var(${item.sizeVar})`,
                  }}
                  className="text-(--ds-ink-primary) leading-tight truncate"
                >
                  {item.sample}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Table
        caption="Typography Tokens & Fluid Scale Specification"
        columns={[
          { key: "role", header: "Role" },
          { key: "font", header: "Typeface" },
          { key: "token", header: "CSS Variable", mono: true },
          { key: "spec", header: "Fluid Scale / Line Height", mono: true },
        ]}
        rows={TYPE_SCALE_SPECS.map((t) => ({
          role: <span className="font-medium text-(--ds-ink-primary)">{t.role}</span>,
          font: t.fontName,
          token: `var(${t.sizeVar})`,
          spec: t.spec,
        }))}
      />
    </div>
  );
}
