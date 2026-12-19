import { CSSProperties, useEffect, useRef, useState } from "react";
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
import { IconButton } from "./IconButton";

export { InlineCode } from "./InlineCode";
export type { InlineCodeProps } from "./InlineCode";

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
  /** Source text displayed and syntax-highlighted. */
  code: string;
  /** Prism language identifier; defaults to `"text"`. */
  language?: string;
  /** Optional filename shown in the header bar. */
  filename?: string;
  /** `"ink"` forces a Carbon E-Ink dark block; `"paper"` follows the active theme. */
  surface?: "ink" | "paper";
  /** Optional surface grain intensity. Defaults to `"off"`. */
  grain?: GrainLevel;
  className?: string;
}

/**
 * Editorial code block with PrismLight syntax highlighting, semantic `<pre>` container,
 * and accessible copy control with live status feedback.
 * Intentionally excluded from the eager barrel export so Prism grammars stay code-split.
 */
export function CodeBlock({
  code,
  language = "text",
  filename,
  surface = "ink",
  grain = "off",
  className = "",
}: CodeBlockProps) {
  const [statusMessage, setStatusMessage] = useState("");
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
      setStatusMessage("Code copied to clipboard");
    } catch {
      setStatusMessage("Failed to copy code");
    }
    if (resetTimerRef.current !== undefined) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      resetTimerRef.current = undefined;
      setCopied(false);
      setStatusMessage("");
    }, 1600);
  };

  const scopedTheme = surface === "ink" ? "ds-theme-dark" : "";
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(grain, "surface");

  return (
    <div
      {...grainAttrs}
      className={`${scopedTheme} ${grainClass} rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) text-(--ds-ink-primary) overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-1.5 border-b border-(--ds-border-subtle) bg-(--ds-bg-subtle)">
        <div className="flex items-center gap-2 ds-font-mono text-xs text-(--ds-ink-muted) min-w-0 truncate">
          {filename && <span className="text-(--ds-ink-primary)">{filename}</span>}
          {filename && language && <span aria-hidden="true">/</span>}
          {language && <span className="uppercase">{language}</span>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span role="status" aria-live="polite" className="visually-hidden">
            {statusMessage}
          </span>
          <IconButton
            icon={
              copied ? (
                <Check size={14} className="text-(--ds-status-success-text)" />
              ) : (
                <Copy size={14} />
              )
            }
            label={copied ? "Copied code to clipboard" : "Copy code to clipboard"}
            variant="ghost"
            onClick={handleCopy}
          />
        </div>
      </div>
      <div className="overflow-x-auto text-[13px]">
        <SyntaxHighlighter
          language={language}
          style={DS_SYNTAX_THEME}
          PreTag="pre"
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
