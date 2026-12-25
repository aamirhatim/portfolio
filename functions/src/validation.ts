export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  turnstileToken: string;
  companyWebsite: string;
  startedAt: number | null;
}

export interface ContactFieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

// Keep limits, regexes, and messages in sync with src/design/components/organisms/contactValidation.ts
export const NAME_MIN_LENGTH = 1;
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;
export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 5000;
export const MAX_URLS_IN_MESSAGE = 2;
export const MIN_SUBMIT_ELAPSED_MS = 3000;
export const MAX_FUTURE_SKEW_MS = 60_000;

// Practical RFC-lite email format check; rejects whitespace and control characters.
const EMAIL_REGEX = /^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]{2,}$/;

// Counts explicit URLs (http/https, www.) and bare domain names with common TLDs.
// Anchored to avoid false positives on abbreviations (e.g. "e.g.") or tech names (e.g. "Node.js", "v10.4").
const URL_REGEX =
  /(?:https?:\/\/[^\s<>"']+|(?<![@\w.])www\.[^\s<>"']+|(?<![@\w./])[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|net|org|io|co|me|dev|app|ai|xyz|info|biz|ru|cn|tk|ml|ga|cf|gq|top|site|online|shop|link|click)(?:\/[^\s<>"']*)?(?![\w.]))/gi;

/**
 * Removes CR/LF characters to prevent email header injection.
 */
export function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

/**
 * Counts URL-like references in a message body.
 */
export function countUrls(text: string): number {
  const matches = text.match(URL_REGEX);
  return matches ? matches.length : 0;
}

/**
 * Parses an unknown JSON request body into typed raw contact fields.
 */
export function parseContactBody(body: unknown): ContactPayload | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }

  const record = body as Record<string, unknown>;
  const asString = (value: unknown): string => (typeof value === "string" ? value : "");

  const rawStartedAt = record.started_at;
  let startedAt: number | null = null;
  if (typeof rawStartedAt === "number" && Number.isFinite(rawStartedAt)) {
    startedAt = rawStartedAt;
  } else if (typeof rawStartedAt === "string" && rawStartedAt.trim() !== "") {
    const parsed = Number(rawStartedAt);
    if (Number.isFinite(parsed)) {
      startedAt = parsed;
    }
  }

  return {
    name: asString(record.name).trim(),
    email: asString(record.email).trim(),
    message: asString(record.message).trim(),
    turnstileToken: asString(record.turnstileToken).trim(),
    companyWebsite: asString(record.company_website).trim(),
    startedAt,
  };
}

/**
 * Returns true when anti-spam honeypot or timing checks indicate a bot submission.
 * Callers must return a fake 200 success and skip Turnstile/email delivery.
 */
export function isBotSubmission(payload: ContactPayload, nowMs: number): boolean {
  if (payload.companyWebsite.length > 0) {
    return true;
  }

  if (payload.startedAt === null) {
    return true;
  }

  const elapsed = nowMs - payload.startedAt;
  if (elapsed < MIN_SUBMIT_ELAPSED_MS || payload.startedAt > nowMs + MAX_FUTURE_SKEW_MS) {
    return true;
  }

  return false;
}

/**
 * Validates genuine user fields and returns per-field error messages when invalid.
 */
export function validateContactFields(payload: ContactPayload): ContactFieldErrors {
  const errors: ContactFieldErrors = {};

  if (payload.name.length < NAME_MIN_LENGTH) {
    errors.name = "Please enter your name.";
  } else if (payload.name.length > NAME_MAX_LENGTH) {
    errors.name = `Name must be ${NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (payload.email.length === 0) {
    errors.email = "Please enter your email address.";
  } else if (payload.email.length > EMAIL_MAX_LENGTH || !EMAIL_REGEX.test(payload.email)) {
    errors.email = "Enter an email address in the format you@example.com.";
  }

  if (payload.message.length < MESSAGE_MIN_LENGTH) {
    errors.message = `Message must be at least ${MESSAGE_MIN_LENGTH} characters.`;
  } else if (payload.message.length > MESSAGE_MAX_LENGTH) {
    errors.message = `Message must be ${MESSAGE_MAX_LENGTH} characters or fewer.`;
  } else if (countUrls(payload.message) > MAX_URLS_IN_MESSAGE) {
    errors.message = `Please include no more than ${MAX_URLS_IN_MESSAGE} links in your message.`;
  }

  return errors;
}
