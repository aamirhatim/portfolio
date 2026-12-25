import { RateLimitChecker } from "./rateLimit.js";
import {
  isBotSubmission,
  parseContactBody,
  stripHeaderBreaks,
  validateContactFields,
} from "./validation.js";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const EXTERNAL_FETCH_TIMEOUT_MS = 6000;

export interface ContactSecrets {
  turnstileSecret: string;
  resendApiKey: string;
  contactTo: string;
  contactFrom: string;
}

export interface ContactRequest {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  ip?: string;
}

export interface ContactResponse {
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}

export interface ContactHandlerDeps {
  getSecrets: () => ContactSecrets;
  checkRateLimit: RateLimitChecker;
  fetchFn?: typeof fetch;
  nowFn?: () => number;
  logError?: (message: string) => void;
}

function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) {
      if (Array.isArray(value)) return value[0] ?? "";
      return value ?? "";
    }
  }
  return "";
}

// Matches plain email addresses (used for CONTACT_TO and plain CONTACT_FROM).
const PLAIN_EMAIL_REGEX = /^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]{2,}$/;
// Matches "Display Name <email@domain.tld>" format for CONTACT_FROM.
const NAMED_EMAIL_REGEX = /^[^<>\r\n]+<[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]{2,}>$/;

/**
 * Extracts the client IP safely from Firebase Hosting / Cloud Functions headers.
 * Prefers `fastly-client-ip` (set by Firebase Hosting's CDN edge), then falls back to
 * the rightmost `x-forwarded-for` entry (harder to spoof than client-controlled leftmost
 * entries) or `req.ip`. For production hardening, also restrict direct `.a.run.app` access
 * so callers cannot bypass Firebase Hosting and forge proxy headers.
 */
export function extractClientIp(req: ContactRequest): string {
  const fastlyIp = getHeaderValue(req.headers, "fastly-client-ip").trim();
  if (fastlyIp) return fastlyIp;

  const forwarded = getHeaderValue(req.headers, "x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return rightmost;
  }
  return (req.ip ?? "unknown").trim() || "unknown";
}

async function fetchWithTimeout(
  fetchFn: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs = EXTERNAL_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function verifyTurnstileToken(
  fetchFn: typeof fetch,
  secret: string,
  token: string,
  clientIp: string
): Promise<boolean> {
  if (!token) return false;

  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (clientIp && clientIp !== "unknown") {
    form.set("remoteip", clientIp);
  }

  const response = await fetchWithTimeout(fetchFn, TURNSTILE_VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  if (!response.ok) return false;

  const data = (await response.json()) as { success?: unknown };
  return data.success === true;
}

/**
 * Framework-agnostic contact submission handler for `/api/contact`.
 * Guarantees no recipient email address, secret, or internal error is ever leaked in responses.
 */
export function createContactHandler(deps: ContactHandlerDeps) {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.nowFn ?? Date.now;
  const logError = deps.logError ?? ((msg) => console.error(msg));

  return async (req: ContactRequest): Promise<ContactResponse> => {
    const baseHeaders = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    };

    if (req.method.toUpperCase() !== "POST") {
      return {
        status: 405,
        headers: { ...baseHeaders, Allow: "POST" },
        body: { ok: false, error: "Method not allowed." },
      };
    }

    const nowMs = nowFn();
    const clientIp = extractClientIp(req);

    // Rate-limit per hashed IP before running validation, Turnstile, or Resend calls.
    try {
      const rateLimit = await deps.checkRateLimit(clientIp, nowMs);
      if (!rateLimit.allowed) {
        return {
          status: 429,
          headers: {
            ...baseHeaders,
            "Retry-After": String(rateLimit.retryAfterSeconds),
          },
          body: {
            ok: false,
            error: "Too many messages sent. Please wait a few minutes and try again.",
          },
        };
      }
    } catch {
      logError("[contact] Rate limit check failed.");
      return {
        status: 500,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    const payload = parseContactBody(req.body);
    if (!payload) {
      return {
        status: 400,
        headers: baseHeaders,
        body: { ok: false, error: "Invalid request payload." },
      };
    }

    // Silent fake 200 success for honeypot hits and fast/missing-timestamp submissions.
    if (isBotSubmission(payload, nowMs)) {
      return {
        status: 200,
        headers: baseHeaders,
        body: { ok: true },
      };
    }

    // Validate fields before consuming single-use Turnstile tokens.
    const fieldErrors = validateContactFields(payload);
    if (Object.keys(fieldErrors).length > 0) {
      return {
        status: 400,
        headers: baseHeaders,
        body: {
          ok: false,
          error: "Please check the highlighted fields and try again.",
          fieldErrors,
        },
      };
    }

    let secrets: ContactSecrets;
    try {
      secrets = deps.getSecrets();
    } catch {
      logError("[contact] Missing required secret configuration.");
      return {
        status: 500,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    const turnstileSecret = secrets.turnstileSecret.trim();
    const resendApiKey = secrets.resendApiKey.trim();
    const contactTo = secrets.contactTo.trim();
    const contactFrom = secrets.contactFrom.trim();

    if (!turnstileSecret || !resendApiKey || !contactTo || !contactFrom) {
      logError("[contact] One or more required secrets are empty.");
      return {
        status: 500,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    if (/[\r\n]/.test(contactTo) || /[\r\n]/.test(contactFrom)) {
      logError("[contact] CONTACT_TO or CONTACT_FROM contains invalid newline characters.");
      return {
        status: 500,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    if (!PLAIN_EMAIL_REGEX.test(contactTo)) {
      logError("[contact] CONTACT_TO must be a plain email address.");
      return {
        status: 500,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    if (!PLAIN_EMAIL_REGEX.test(contactFrom) && !NAMED_EMAIL_REGEX.test(contactFrom)) {
      logError("[contact] CONTACT_FROM must be a valid email or 'Name <email>'.");
      return {
        status: 500,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    // Verify Cloudflare Turnstile token server-side with secret and client IP.
    let turnstileValid = false;
    try {
      turnstileValid = await verifyTurnstileToken(
        fetchFn,
        turnstileSecret,
        payload.turnstileToken,
        clientIp
      );
    } catch {
      logError("[contact] Turnstile verification request failed.");
      return {
        status: 400,
        headers: baseHeaders,
        body: { ok: false, error: "Security verification failed. Please try again." },
      };
    }

    if (!turnstileValid) {
      return {
        status: 400,
        headers: baseHeaders,
        body: { ok: false, error: "Security verification failed. Please try again." },
      };
    }

    // Deliver single triage email via Resend (never auto-reply to sender).
    const safeName = stripHeaderBreaks(payload.name);
    const safeEmail = stripHeaderBreaks(payload.email);
    const timestampIso = new Date(nowMs).toISOString();
    const bodyText = [
      `Name: ${safeName}`,
      `Email: ${safeEmail}`,
      `Submitted: ${timestampIso}`,
      "",
      payload.message,
    ].join("\n");

    try {
      const resendRes = await fetchWithTimeout(fetchFn, RESEND_EMAILS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: contactFrom,
          to: [contactTo],
          reply_to: safeEmail,
          subject: `[aamirhusain.me] ${safeName}`,
          text: bodyText,
        }),
      });

      if (!resendRes.ok) {
        logError(`[contact] Resend API returned HTTP ${resendRes.status}.`);
        return {
          status: 502,
          headers: baseHeaders,
          body: { ok: false, error: "Unable to send your message right now. Please try again later." },
        };
      }
    } catch {
      logError("[contact] Resend API request failed.");
      return {
        status: 502,
        headers: baseHeaders,
        body: { ok: false, error: "Unable to send your message right now. Please try again later." },
      };
    }

    return {
      status: 200,
      headers: baseHeaders,
      body: { ok: true },
    };
  };
}
