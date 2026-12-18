import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import c from "react-syntax-highlighter/dist/esm/languages/prism/c";
import cpp from "react-syntax-highlighter/dist/esm/languages/prism/cpp";
import css from "react-syntax-highlighter/dist/esm/languages/prism/css";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import json from "react-syntax-highlighter/dist/esm/languages/prism/json";
import jsx from "react-syntax-highlighter/dist/esm/languages/prism/jsx";
import markdown from "react-syntax-highlighter/dist/esm/languages/prism/markdown";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import tsx from "react-syntax-highlighter/dist/esm/languages/prism/tsx";
import typescript from "react-syntax-highlighter/dist/esm/languages/prism/typescript";
import yaml from "react-syntax-highlighter/dist/esm/languages/prism/yaml";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

SyntaxHighlighter.registerLanguage("bash", bash);
SyntaxHighlighter.registerLanguage("sh", bash);
SyntaxHighlighter.registerLanguage("c", c);
SyntaxHighlighter.registerLanguage("cpp", cpp);
SyntaxHighlighter.registerLanguage("css", css);
SyntaxHighlighter.registerLanguage("javascript", javascript);
SyntaxHighlighter.registerLanguage("js", javascript);
SyntaxHighlighter.registerLanguage("json", json);
SyntaxHighlighter.registerLanguage("jsx", jsx);
SyntaxHighlighter.registerLanguage("markdown", markdown);
SyntaxHighlighter.registerLanguage("md", markdown);
SyntaxHighlighter.registerLanguage("python", python);
SyntaxHighlighter.registerLanguage("py", python);
SyntaxHighlighter.registerLanguage("sql", sql);
SyntaxHighlighter.registerLanguage("tsx", tsx);
SyntaxHighlighter.registerLanguage("typescript", typescript);
SyntaxHighlighter.registerLanguage("ts", typescript);
SyntaxHighlighter.registerLanguage("yaml", yaml);
SyntaxHighlighter.registerLanguage("yml", yaml);

export interface InlineCodeProps {
  children: ReactNode;
  className?: string;
}

/**
 * Inline monospace code span with syntax-accented text calibrated to paper and e-ink surfaces.
 */
export function InlineCode({ children, className = "" }: InlineCodeProps) {
  return (
    <code
      className={`ds-font-mono text-[0.875em] px-1.5 py-0.5 rounded-[var(--ds-radius-xs)] bg-(--ds-bg-subtle) text-(--ds-syntax-keyword) border border-(--ds-border-subtle) ${className}`}
    >
      {children}
    </code>
  );
}

const DS_SYNTAX_THEME: Record<string, CSSProperties> = {
  'code[class*="language-"]': {
    color: "var(--ds-ink-primary)",
    background: "transparent",
    fontFamily: "var(--ds-font-mono)",
    textAlign: "left",
    whiteSpace: "pre",
    wordSpacing: "normal",
    wordBreak: "normal",
    wordWrap: "normal",
    lineHeight: 1.65,
    tabSize: 2,
  },
  'pre[class*="language-"]': {
    color: "var(--ds-ink-primary)",
    background: "transparent",
    fontFamily: "var(--ds-font-mono)",
    margin: 0,
    padding: "1rem",
    overflow: "auto",
  },
  comment: { color: "var(--ds-syntax-comment)", fontStyle: "italic" },
  prolog: { color: "var(--ds-syntax-comment)" },
  doctype: { color: "var(--ds-syntax-comment)" },
  cdata: { color: "var(--ds-syntax-comment)" },
  punctuation: { color: "var(--ds-syntax-punctuation)" },
  keyword: { color: "var(--ds-syntax-keyword)", fontWeight: 500 },
  operator: { color: "var(--ds-syntax-keyword)" },
  boolean: { color: "var(--ds-syntax-keyword)" },
  builtin: { color: "var(--ds-syntax-keyword)" },
  constant: { color: "var(--ds-syntax-keyword)" },
  important: { color: "var(--ds-syntax-keyword)", fontWeight: 600 },
  tag: { color: "var(--ds-syntax-component)" },
  "class-name": { color: "var(--ds-syntax-component)" },
  function: { color: "var(--ds-syntax-component)" },
  namespace: { color: "var(--ds-syntax-component)" },
  string: { color: "var(--ds-syntax-string)" },
  char: { color: "var(--ds-syntax-string)" },
  "template-string": { color: "var(--ds-syntax-string)" },
  "attr-value": { color: "var(--ds-syntax-string)" },
  regex: { color: "var(--ds-syntax-string)" },
  "attr-name": { color: "var(--ds-syntax-attr)" },
  property: { color: "var(--ds-syntax-attr)" },
  number: { color: "var(--ds-syntax-attr)" },
  symbol: { color: "var(--ds-syntax-attr)" },
  variable: { color: "var(--ds-ink-primary)" },
};

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  /** 'ink' forces a Carbon E-Ink dark block even on Light paper; 'paper' follows the active theme. */
  surface?: "ink" | "paper";
  /** Optional surface grain intensity. Defaults to 'off'. */
  grain?: GrainLevel;
  className?: string;
}

/**
 * Editorial code block with v10 PrismLight syntax highlighting, optional forced dark-ink theme, and copy control.
 */
export function CodeBlock({
  code,
  language = "tsx",
  filename,
  surface = "ink",
  grain = "off",
  className = "",
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== undefined) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (resetTimerRef.current !== undefined) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = undefined;
        setCopied(false);
      }, 1600);
    } catch {
      // Ignore clipboard failures in non-secure contexts
    }
  };

  const scopedTheme = surface === "ink" ? "ds-theme-dark" : "";
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(grain, "surface");

  return (
    <div
      {...grainAttrs}
      className={`${scopedTheme} ${grainClass} rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) text-(--ds-ink-primary) overflow-hidden ${className}`}
    >
      {(filename || language) && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-(--ds-border-subtle) bg-(--ds-bg-subtle)">
          <div className="flex items-center gap-2 ds-font-mono text-xs text-(--ds-ink-muted)">
            {filename && <span className="text-(--ds-ink-primary)">{filename}</span>}
            {filename && language && <span aria-hidden="true">/</span>}
            {language && <span className="uppercase">{language}</span>}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? "Copied code to clipboard" : "Copy code to clipboard"}
            className="inline-flex items-center gap-1.5 px-2 py-1 text-xs ds-font-mono rounded-[var(--ds-radius-xs)] text-(--ds-ink-muted) hover:text-(--ds-ink-primary) hover:bg-(--ds-bg-hover) transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={13} aria-hidden="true" className="text-(--ds-status-success)" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={13} aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
      <div className="overflow-x-auto text-[13px]">
        <SyntaxHighlighter
          language={language}
          style={DS_SYNTAX_THEME}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: "1rem",
            background: "transparent",
            fontSize: "0.8125rem",
            lineHeight: 1.65,
            fontFamily: "var(--ds-font-mono)",
          }}
          codeTagProps={{
            style: { fontFamily: "var(--ds-font-mono)" },
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
