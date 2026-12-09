import { RefObject } from "react";
import { ActionLink, Badge, Callout, CodeBlock, Divider, Table } from "../../components";
import { ArticleSurfaceMode, MockProjectArticle } from "./projectArticleMockData";

export interface MockArticleContentProps {
  project: MockProjectArticle;
  surface: ArticleSurfaceMode;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

/**
 * Editorial project article renderer used inside Storybook layout mockups.
 * Uses design-system typography and atoms, adapting cleanly across paper and red accent surfaces.
 */
export function MockArticleContent({
  project,
  surface,
  headingRef,
}: MockArticleContentProps) {
  const isAccent = surface === "accent";
  const dividerTone = isAccent ? "on-accent" : "default";
  const linkSurface = isAccent ? "accent" : "paper";

  const eyebrowClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/75"
    : "text-(--ds-accent-text)";
  const titleClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-ink-primary)";
  const leadClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/90"
    : "text-(--ds-ink-secondary)";
  const headingClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-ink-primary)";
  const bodyClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/88"
    : "text-(--ds-ink-secondary)";
  const mutedClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/70"
    : "text-(--ds-ink-muted)";

  return (
    <article className="mx-auto w-full max-w-[65ch] flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3 ds-font-mono text-xs uppercase tracking-[0.12em]">
          <span className={eyebrowClass}>
            {project.date} · {project.readingTime}
          </span>
        </div>

        <h3
          ref={headingRef}
          tabIndex={-1}
          className={`ds-font-display text-[clamp(2.25rem,1.8rem+1.8vw,3.25rem)] font-normal leading-[0.95] tracking-[0.02em] m-0 focus:outline-none ${titleClass}`}
        >
          {project.title}
        </h3>

        <p
          className={`ds-font-serif text-[length:var(--ds-text-lead)] leading-relaxed m-0 ${leadClass}`}
        >
          {project.lead}
        </p>

        {(project.codeUrl || project.videoUrl) && (
          <div className="flex flex-wrap items-center gap-5 pt-1">
            {project.codeUrl && (
              <ActionLink variant="cta" surface={linkSurface} href={project.codeUrl} external>
                Source Code
              </ActionLink>
            )}
            {project.videoUrl && (
              <ActionLink variant="cta" surface={linkSurface} href={project.videoUrl} external>
                Live Demo
              </ActionLink>
            )}
          </div>
        )}
      </header>

      <Divider variant="hairline" tone={dividerTone} />

      {/* Editorial architecture diagram specimen */}
      <figure
        className={`m-0 rounded-[var(--ds-radius-md)] border p-4 flex flex-col gap-3 ${
          isAccent
            ? "border-(--ds-raw-bg-surface-light)/30 bg-(--ds-raw-bg-canvas-dark)/18"
            : "border-(--ds-border-subtle) bg-(--ds-bg-subtle)/70"
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {project.figureNodes.map((node) => (
            <div
              key={node.label}
              className={`rounded-[var(--ds-radius-sm)] border px-3 py-2.5 flex flex-col gap-1 ${
                isAccent
                  ? "border-(--ds-raw-bg-surface-light)/25 bg-(--ds-raw-bg-canvas-dark)/20"
                  : "border-(--ds-border-subtle) bg-(--ds-bg-surface)"
              }`}
            >
              <span
                className={`ds-font-mono text-[11px] font-semibold uppercase tracking-[0.08em] ${eyebrowClass}`}
              >
                {node.label}
              </span>
              <span className={`ds-font-sans text-xs ${bodyClass}`}>{node.detail}</span>
            </div>
          ))}
        </div>
        <figcaption
          className={`ds-font-mono text-[11px] uppercase tracking-[0.1em] ${mutedClass}`}
        >
          {project.figureCaption}
        </figcaption>
      </figure>

      {/* Narrative prose sections */}
      {project.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-3">
          <h4
            className={`ds-font-serif text-[length:var(--ds-text-h3)] font-semibold leading-snug m-0 ${headingClass}`}
          >
            {section.heading}
          </h4>
          {section.paragraphs.map((paragraph, pIdx) => (
            <p
              key={pIdx}
              className={`ds-font-sans text-[15px] sm:text-base leading-[1.7] m-0 ${bodyClass}`}
            >
              {paragraph}
            </p>
          ))}
          {section.bullets && section.bullets.length > 0 && (
            <ul className={`m-0 pl-5 flex flex-col gap-1.5 text-[15px] leading-[1.6] ${bodyClass}`}>
              {section.bullets.map((bullet, bIdx) => (
                <li key={bIdx}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {/* Core implementation excerpt */}
      <CodeBlock
        filename={project.codeFilename}
        language={project.codeLanguage}
        surface={isAccent ? "ink" : "paper"}
        code={project.codeSnippet}
      />

      {/* Key engineering callout */}
      {isAccent ? (
        <aside className="rounded-[var(--ds-radius-md)] border border-(--ds-raw-bg-surface-light)/30 border-l-[3px] border-l-(--ds-raw-bg-surface-light) bg-(--ds-raw-bg-canvas-dark)/18 px-4 py-3.5 flex flex-col gap-1">
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-raw-bg-surface-light)/75">
            Editor&apos;s Note · {project.calloutTitle}
          </span>
          <p className="ds-font-sans text-sm leading-relaxed m-0 text-(--ds-raw-bg-surface-light)/90">
            {project.calloutBody}
          </p>
        </aside>
      ) : (
        <Callout variant="editorial" title={project.calloutTitle}>
          {project.calloutBody}
        </Callout>
      )}

      {/* Measured benchmarks */}
      {isAccent ? (
        <div className="w-full overflow-x-auto rounded-[var(--ds-radius-md)] border border-(--ds-raw-bg-surface-light)/30 bg-(--ds-raw-bg-canvas-dark)/18">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="px-4 py-2.5 text-left ds-font-mono text-xs uppercase tracking-[0.1em] text-(--ds-raw-bg-surface-light)/75 border-b border-(--ds-raw-bg-surface-light)/20">
              Measured Performance Benchmarks
            </caption>
            <thead>
              <tr className="border-b border-(--ds-raw-bg-surface-light)/35">
                <th scope="col" className="px-4 py-2 ds-font-mono text-xs uppercase text-(--ds-raw-bg-surface-light)/75">
                  Benchmark
                </th>
                <th scope="col" className="px-4 py-2 ds-font-mono text-xs uppercase text-(--ds-raw-bg-surface-light)/75">
                  Baseline
                </th>
                <th scope="col" className="px-4 py-2 ds-font-mono text-xs uppercase text-right text-(--ds-raw-bg-surface-light)/75">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {project.metrics.map((row) => (
                <tr key={row.component} className="border-t border-(--ds-raw-bg-surface-light)/15">
                  <td className="px-4 py-2.5 text-(--ds-raw-bg-surface-light) font-medium">
                    {row.component}
                  </td>
                  <td className="px-4 py-2.5 ds-font-mono text-xs text-(--ds-raw-bg-surface-light)/75">
                    {row.baseline}
                  </td>
                  <td className="px-4 py-2.5 ds-font-mono text-xs text-right text-(--ds-raw-bg-surface-light) font-semibold">
                    {row.result}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Table
          caption="Measured Performance Benchmarks"
          columns={[
            { key: "component", header: "Benchmark" },
            { key: "metric", header: "Workload", mono: true },
            { key: "baseline", header: "Baseline", mono: true },
            { key: "result", header: "Measured", mono: true, align: "right" },
          ]}
          rows={project.metrics.map((row) => ({
            component: (
              <span className="font-medium text-(--ds-ink-primary)">{row.component}</span>
            ),
            metric: <span className="text-(--ds-ink-muted)">{row.metric}</span>,
            baseline: row.baseline,
            result: (
              <span className="font-semibold text-(--ds-accent-text)">{row.result}</span>
            ),
          }))}
        />
      )}

      <Divider variant="hairline" tone={dividerTone} />

      <footer className="flex flex-col gap-3 pb-2">
        <span className={`ds-font-mono text-[11px] uppercase tracking-[0.14em] ${mutedClass}`}>
          Keywords &amp; Stack
        </span>
        <div className="flex flex-wrap gap-2">
          {project.skills.map((skill) =>
            isAccent ? (
              <span
                key={skill}
                className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium ds-font-mono rounded-[var(--ds-radius-xs)] border border-(--ds-raw-bg-surface-light)/35 bg-(--ds-raw-bg-surface-light)/10 text-(--ds-raw-bg-surface-light)"
              >
                {skill}
              </span>
            ) : (
              <Badge key={skill} variant="neutral" size="sm">
                {skill}
              </Badge>
            )
          )}
        </div>
      </footer>
    </article>
  );
}
