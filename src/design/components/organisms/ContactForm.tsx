import { FormEvent, ReactNode, useEffect, useId, useRef, useState } from "react";
import { RotateCcw, Send } from "lucide-react";
import { GrainLevel } from "../../tokens/grain";
import { Button } from "../atoms/Button";
import { Divider } from "../atoms/Divider";
import { Input } from "../atoms/Input";
import { PaperSheet } from "../atoms/PaperSheet";
import { Textarea } from "../atoms/Textarea";
import { Callout } from "../molecules/Callout";
import { TurnstileWidget } from "../molecules/TurnstileWidget";
import {
  CONTACT_LIMITS,
  ContactFieldErrors,
  ContactFieldValues,
  ContactSubmissionPayload,
  ContactSubmitResult,
  submitContactRequest,
  validateContactField,
  validateContactForm,
} from "./contactValidation";

export type ContactSubmitStatus = "idle" | "submitting" | "success" | "error";

export interface ContactFormProps {
  /** Public Cloudflare Turnstile site key (e.g. from `VITE_TURNSTILE_SITE_KEY`). */
  turnstileSiteKey?: string;
  /** Optional custom submit handler (used by Storybook simulation modes). */
  onSubmitHandler?: (payload: ContactSubmissionPayload) => Promise<ContactSubmitResult>;
  /** Same-origin backend endpoint path. Defaults to `"/api/contact"`. */
  endpoint?: string;
  /** Optional heading text. Defaults to `"Get in Touch"`. */
  title?: string;
  /** Optional short lead copy shown under the heading. */
  description?: ReactNode;
  /** Wrap inside a bottom-flush `PaperSheet`. Defaults to `true`. */
  withPaperSheet?: boolean;
  /** Removes top corner radius and side borders below `lg` when `withPaperSheet` is true. */
  fullBleedMobile?: boolean;
  /** Paper surface grain intensity. Defaults to `"low"`. */
  grain?: GrainLevel;
  /** Disables Turnstile requirement strictly for simulated Storybook previews. */
  skipTurnstile?: boolean;
  className?: string;
}

const DEFAULT_DESCRIPTION = (
  <>
    I&apos;d love to chat more about engineering roles, collaborations or technical questions. You
    can also reach out on{" "}
    <a
      href="https://linkedin.com/in/aamirhatim"
      target="_blank"
      rel="noopener noreferrer"
      className="text-(--ds-accent-text) hover:text-(--ds-accent-text-hover) underline underline-offset-4 transition-colors"
    >
      LinkedIn
    </a>
    .
  </>
);

/**
 * Editorial contact form with inline post-interaction validation, honeypot & mount timing
 * anti-spam fields, Cloudflare Turnstile verification, and accessible confirmation/error states.
 * Contains zero email addresses or `mailto:` links and sends no auto-reply to the sender.
 */
export function ContactForm({
  turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "",
  onSubmitHandler,
  endpoint = "/api/contact",
  title = "Get in Touch",
  description = DEFAULT_DESCRIPTION,
  withPaperSheet = true,
  fullBleedMobile = false,
  grain = "low",
  skipTurnstile = false,
  className = "",
}: ContactFormProps) {
  const headingId = useId();
  const honeypotId = useId();
  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const messageRef = useRef<HTMLTextAreaElement | null>(null);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const successRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef(false);

  const [values, setValues] = useState<ContactFieldValues>({
    name: "",
    email: "",
    message: "",
  });
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [startedAt] = useState<number>(() => Date.now());
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactFieldValues, boolean>>>({});
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<ContactSubmitStatus>("idle");
  const [submitError, setSubmitError] = useState("");

  // Move focus to the confirmation callout on successful submission.
  useEffect(() => {
    if (status === "success") {
      successRef.current?.focus();
    }
  }, [status]);

  const requireTurnstile = !skipTurnstile && Boolean(turnstileSiteKey);

  const handleFieldChange = (field: keyof ContactFieldValues, nextValue: string) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));

    // Clear existing inline errors once resolved without nagging while typing.
    if (errors[field]) {
      const nextError = validateContactField(field, nextValue);
      if (!nextError) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    }

    if (status === "error") {
      setStatus("idle");
      setSubmitError("");
    }
  };

  const handleFieldBlur = (field: keyof ContactFieldValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (values[field].length === 0 && !touched[field]) {
      return;
    }
    const fieldError = validateContactField(field, values[field]);
    setErrors((prev) => ({ ...prev, [field]: fieldError }));
  };

  const focusFirstInvalid = (fieldErrors: ContactFieldErrors) => {
    if (fieldErrors.name) {
      nameRef.current?.focus();
    } else if (fieldErrors.email) {
      emailRef.current?.focus();
    } else if (fieldErrors.message) {
      messageRef.current?.focus();
    } else if (fieldErrors.turnstile) {
      turnstileRef.current?.focus();
    }
  };

  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileResetKey((prev) => prev + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlightRef.current || status === "success") return;

    setTouched({ name: true, email: true, message: true });
    const validationErrors = validateContactForm(values, turnstileToken, requireTurnstile);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      focusFirstInvalid(validationErrors);
      return;
    }

    inFlightRef.current = true;
    setStatus("submitting");
    setSubmitError("");

    const payload: ContactSubmissionPayload = {
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
      turnstileToken,
      company_website: companyWebsite,
      started_at: startedAt,
    };

    try {
      const result = onSubmitHandler
        ? await onSubmitHandler(payload)
        : await submitContactRequest(payload, endpoint);

      if (result.ok) {
        setStatus("success");
        setValues({ name: "", email: "", message: "" });
        setCompanyWebsite("");
        setErrors({});
        return;
      }

      if (result.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...result.fieldErrors }));
        focusFirstInvalid(result.fieldErrors);
      }

      setStatus("error");
      setSubmitError(
        result.error ?? "Something went wrong while sending your message. Please try again."
      );
      if (requireTurnstile) {
        resetTurnstile();
      }
    } catch {
      setStatus("error");
      setSubmitError("Unable to send your message right now. Please try again.");
      if (requireTurnstile) {
        resetTurnstile();
      }
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleRetry = () => {
    setStatus("idle");
    setSubmitError("");
    if (requireTurnstile) {
      resetTurnstile();
    }
    nameRef.current?.focus();
  };

  const isSubmitting = status === "submitting";
  const content = (
    <div className="w-full max-w-xl flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <h2
          id={headingId}
          tabIndex={-1}
          className="ds-font-serif text-3xl sm:text-4xl font-semibold tracking-tight m-0 text-(--ds-ink-primary) focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-solid) rounded-[var(--ds-radius-xs)] w-fit"
        >
          {title}
        </h2>
        {description && (
          <p className="ds-font-sans text-sm sm:text-base text-(--ds-ink-secondary) m-0 leading-relaxed">
            {description}
          </p>
        )}
        <Divider variant="hairline" />
      </header>

      {status === "success" ? (
        <div
          ref={successRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-text) rounded-[var(--ds-radius-sm)]"
        >
          <Callout variant="success" title="Thanks — your message has been sent." />
        </div>
      ) : (
        <form
          method="POST"
          action={endpoint}
          noValidate
          aria-labelledby={headingId}
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
        >
          {/* Visually hidden anti-spam honeypot */}
          <div className="visually-hidden" aria-hidden="true">
            <label htmlFor={honeypotId}>Company website</label>
            <input
              id={honeypotId}
              name="company_website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={companyWebsite}
              onChange={(event) => setCompanyWebsite(event.target.value)}
            />
          </div>

          <input type="hidden" name="started_at" value={startedAt} />

          <Input
            ref={nameRef}
            name="name"
            type="text"
            label="Name"
            required
            autoComplete="name"
            enterKeyHint="next"
            maxLength={CONTACT_LIMITS.nameMax}
            value={values.name}
            disabled={isSubmitting}
            error={errors.name}
            textSizeClassName="text-base"
            className="min-h-11"
            onChange={(event) => handleFieldChange("name", event.target.value)}
            onBlur={() => handleFieldBlur("name")}
          />

          <Input
            ref={emailRef}
            name="email"
            type="email"
            label="Email"
            required
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            maxLength={CONTACT_LIMITS.emailMax}
            value={values.email}
            disabled={isSubmitting}
            error={errors.email}
            textSizeClassName="text-base"
            className="min-h-11"
            onChange={(event) => handleFieldChange("email", event.target.value)}
            onBlur={() => handleFieldBlur("email")}
          />

          <Textarea
            ref={messageRef}
            name="message"
            label="Message"
            required
            rows={6}
            maxLength={CONTACT_LIMITS.messageMax}
            hint={`${values.message.trim().length} / ${CONTACT_LIMITS.messageMax} characters`}
            value={values.message}
            disabled={isSubmitting}
            error={errors.message}
            textSizeClassName="text-base"
            className="min-h-36 resize-y"
            onChange={(event) => handleFieldChange("message", event.target.value)}
            onBlur={() => handleFieldBlur("message")}
          />

          {requireTurnstile && (
            <div
              ref={turnstileRef}
              tabIndex={-1}
              className="rounded-[var(--ds-radius-sm)] focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-text) focus-visible:outline-offset-2"
            >
              <TurnstileWidget
                siteKey={turnstileSiteKey}
                resetKey={turnstileResetKey}
                error={errors.turnstile}
                onTokenChange={(token) => {
                  setTurnstileToken(token);
                  if (token && errors.turnstile) {
                    setErrors((prev) => ({ ...prev, turnstile: undefined }));
                  }
                }}
              />
            </div>
          )}

          {status === "error" && submitError && (
            <div role="alert" aria-live="assertive" className="flex flex-col gap-3">
              <Callout variant="error" title="Message not sent">
                <p className="m-0 mb-3">{submitError}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  leadingIcon={<RotateCcw size={15} />}
                  onClick={handleRetry}
                  className="min-h-11"
                >
                  Try again
                </Button>
              </Callout>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              leadingIcon={<Send size={16} />}
              className="min-h-11 w-full sm:w-auto"
            >
              {isSubmitting ? "Sending…" : "Send message"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );

  if (!withPaperSheet) {
    return <div className={className}>{content}</div>;
  }

  return (
    <PaperSheet
      as="section"
      aria-labelledby={headingId}
      grain={grain}
      fullBleedMobile={fullBleedMobile}
      className={className}
    >
      {content}
    </PaperSheet>
  );
}
