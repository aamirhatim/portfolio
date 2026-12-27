import { useEffect, useRef, useState } from "react";

const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// Cloudflare Turnstile's `flexible` mode enforces a 300px minimum width.
const TURNSTILE_FLEXIBLE_MIN_WIDTH = 300;
const TURNSTILE_MIN_HEIGHT_CLASS = {
  flexible: "min-h-[65px]",
  compact: "min-h-[140px]",
} as const;

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "compact" | "flexible";
  appearance?: "always" | "execute" | "interaction-only";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  "timeout-callback"?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstileLoadPromise: Promise<TurnstileApi> | null = null;

function loadTurnstileScript(): Promise<TurnstileApi> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Turnstile requires a browser environment."));
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileLoadPromise) {
    return turnstileLoadPromise;
  }

  turnstileLoadPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );

    const onLoad = () => {
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        turnstileLoadPromise = null;
        reject(new Error("Turnstile API did not initialize."));
      }
    };

    const onError = (failedScript: HTMLScriptElement) => {
      turnstileLoadPromise = null;
      failedScript.remove();
      reject(new Error("Failed to load Turnstile script."));
    };

    if (existing) {
      existing.addEventListener("load", onLoad, { once: true });
      existing.addEventListener("error", () => onError(existing), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", () => onError(script), { once: true });
    document.head.appendChild(script);
  });

  return turnstileLoadPromise;
}

function resolveWidgetTheme(container: HTMLElement | null): "light" | "dark" {
  if (container?.closest(".ds-theme-dark")) return "dark";
  if (container?.closest(".ds-theme-light")) return "light";
  const metaContent = document
    .querySelector('meta[name="color-scheme"]')
    ?.getAttribute("content");
  if (metaContent === "dark") return "dark";
  if (metaContent === "light") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export interface TurnstileWidgetProps {
  /** Public Cloudflare Turnstile site key. */
  siteKey: string;
  /** Called with a fresh verification token, or empty string when expired/errored. */
  onTokenChange: (token: string) => void;
  /** Increment to force a widget reset after a failed/retried submit. */
  resetKey?: number;
  /** Optional accessible label error message displayed below the widget. */
  error?: string;
  /** Optional extra class names on the outer wrapper. */
  className?: string;
}

/**
 * Accessible explicit-render Cloudflare Turnstile widget adapted to the v10 Light/Dark theme.
 */
export function TurnstileWidget({
  siteKey,
  onTokenChange,
  resetKey = 0,
  error,
  className = "",
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const prevResetKeyRef = useRef(resetKey);
  const lastSizeRef = useRef<"flexible" | "compact" | null>(null);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark" | null>(null);
  const [widgetSize, setWidgetSize] = useState<"flexible" | "compact" | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  // Switch to `compact` (150x140) when container is narrower than `flexible`'s 300px minimum.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const syncSize = (width: number) => {
      if (width <= 0) return;
      const nextSize: "flexible" | "compact" =
        width < TURNSTILE_FLEXIBLE_MIN_WIDTH ? "compact" : "flexible";
      if (lastSizeRef.current === nextSize) return;
      if (lastSizeRef.current !== null) {
        onTokenChangeRef.current("");
      }
      lastSizeRef.current = nextSize;
      setWidgetSize(nextSize);
    };

    syncSize(container.getBoundingClientRect().width);

    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        syncSize(entry.contentRect.width);
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Track theme changes from scoped Storybook frames, <meta name="color-scheme">, or OS preference.
  useEffect(() => {
    const syncTheme = () => {
      setResolvedTheme(resolveWidgetTheme(containerRef.current));
    };

    syncTheme();

    const meta = document.querySelector('meta[name="color-scheme"]');
    const observer = meta ? new MutationObserver(syncTheme) : null;
    if (meta && observer) {
      observer.observe(meta, { attributes: true, attributeFilter: ["content"] });
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", syncTheme);

    return () => {
      observer?.disconnect();
      media.removeEventListener("change", syncTheme);
    };
  }, []);

  // Render Turnstile explicitly and clean up on unmount or theme/size/siteKey change.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !siteKey || !resolvedTheme || !widgetSize) return;

    let cancelled = false;

    loadTurnstileScript()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;
        setLoadFailed(false);

        if (widgetIdRef.current) {
          try {
            turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore cleanup errors on stale widget IDs
          }
          widgetIdRef.current = null;
        }

        containerRef.current.innerHTML = "";
        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: resolvedTheme,
          size: widgetSize,
          appearance: "always",
          callback: (token) => onTokenChangeRef.current(token),
          "expired-callback": () => onTokenChangeRef.current(""),
          "error-callback": () => onTokenChangeRef.current(""),
          "timeout-callback": () => onTokenChangeRef.current(""),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          onTokenChangeRef.current("");
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore cleanup errors on unmount
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, resolvedTheme, widgetSize]);

  // Reset single-use token when parent bumps `resetKey`.
  useEffect(() => {
    if (prevResetKeyRef.current === resetKey) return;
    prevResetKeyRef.current = resetKey;
    onTokenChangeRef.current("");
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // Ignore reset errors if widget is mid-teardown
      }
    }
  }, [resetKey]);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div
        ref={containerRef}
        className={`${TURNSTILE_MIN_HEIGHT_CLASS[widgetSize ?? "flexible"]} w-full min-w-0 shrink-0 leading-none overflow-visible`}
        aria-label="Human verification challenge"
      />
      {loadFailed && (
        <p role="alert" className="text-xs font-medium text-(--ds-status-error-text) m-0">
          Security verification could not load. Please check any script blockers and refresh.
        </p>
      )}
      {error && !loadFailed && (
        <p role="alert" className="text-xs font-medium text-(--ds-status-error-text) m-0">
          {error}
        </p>
      )}
    </div>
  );
}
