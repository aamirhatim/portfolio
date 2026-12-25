export interface ContactFieldValues {
  name: string;
  email: string;
  message: string;
}

export interface ContactFieldErrors {
  name?: string;
  email?: string;
  message?: string;
  turnstile?: string;
}

export interface ContactSubmissionPayload extends ContactFieldValues {
  turnstileToken: string;
  company_website: string;
  started_at: number;
}

export interface ContactSubmitResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Partial<Pick<ContactFieldErrors, "name" | "email" | "message">>;
}

// Keep limits, regexes, and messages in sync with functions/src/validation.ts
export const CONTACT_LIMITS = {
  nameMin: 1,
  nameMax: 100,
  emailMax: 254,
  messageMin: 10,
  messageMax: 5000,
  maxUrls: 2,
} as const;

const EMAIL_REGEX = /^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]{2,}$/;

const URL_REGEX =
  /(?:https?:\/\/[^\s<>"']+|(?<![@\w.])www\.[^\s<>"']+|(?<![@\w./])[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|net|org|io|co|me|dev|app|ai|xyz|info|biz|ru|cn|tk|ml|ga|cf|gq|top|site|online|shop|link|click)(?:\/[^\s<>"']*)?(?![\w.]))/gi;

/**
 * Counts explicit and bare-domain URLs inside a message.
 */
export function countMessageUrls(text: string): number {
  const matches = text.match(URL_REGEX);
  return matches ? matches.length : 0;
}

/**
 * Validates a single contact field for blur/clear UX feedback.
 */
export function validateContactField(
  field: keyof ContactFieldValues,
  rawValue: string
): string | undefined {
  const value = rawValue.trim();

  if (field === "name") {
    if (value.length < CONTACT_LIMITS.nameMin) {
      return "Please enter your name.";
    }
    if (value.length > CONTACT_LIMITS.nameMax) {
      return `Name must be ${CONTACT_LIMITS.nameMax} characters or fewer.`;
    }
    return undefined;
  }

  if (field === "email") {
    if (value.length === 0) {
      return "Please enter your email address.";
    }
    if (value.length > CONTACT_LIMITS.emailMax || !EMAIL_REGEX.test(value)) {
      return "Enter an email address in the format you@example.com.";
    }
    return undefined;
  }

  if (value.length < CONTACT_LIMITS.messageMin) {
    return `Message must be at least ${CONTACT_LIMITS.messageMin} characters.`;
  }
  if (value.length > CONTACT_LIMITS.messageMax) {
    return `Message must be ${CONTACT_LIMITS.messageMax} characters or fewer.`;
  }
  if (countMessageUrls(value) > CONTACT_LIMITS.maxUrls) {
    return `Please include no more than ${CONTACT_LIMITS.maxUrls} links in your message.`;
  }
  return undefined;
}

/**
 * Validates all fields before submitting to `/api/contact`.
 */
export function validateContactForm(
  values: ContactFieldValues,
  turnstileToken: string,
  requireTurnstile: boolean
): ContactFieldErrors {
  const errors: ContactFieldErrors = {};
  const nameError = validateContactField("name", values.name);
  const emailError = validateContactField("email", values.email);
  const messageError = validateContactField("message", values.message);

  if (nameError) errors.name = nameError;
  if (emailError) errors.email = emailError;
  if (messageError) errors.message = messageError;
  if (requireTurnstile && !turnstileToken) {
    errors.turnstile = "Please complete the verification challenge before sending.";
  }

  return errors;
}

/**
 * Default same-origin submission helper for the Firebase Hosting `/api/contact` rewrite.
 */
export async function submitContactRequest(
  payload: ContactSubmissionPayload,
  endpoint = "/api/contact"
): Promise<ContactSubmitResult> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Keep generic error when body is empty or non-JSON
  }

  if (response.ok && data.ok === true) {
    return { ok: true };
  }

  const fieldErrors =
    response.status === 400 &&
    typeof data.fieldErrors === "object" &&
    data.fieldErrors !== null
      ? (data.fieldErrors as ContactSubmitResult["fieldErrors"])
      : undefined;

  return {
    ok: false,
    error:
      typeof data.error === "string" && data.error.trim().length > 0
        ? data.error
        : "Something went wrong while sending your message. Please try again.",
    fieldErrors,
  };
}
