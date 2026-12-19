import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  Button,
  Callout,
  Divider,
  IconButton,
  Input,
  PaperSheet,
} from "../../../design/components";

export interface AdminLoginFormProps {
  error: string;
  submitting: boolean;
  googleSubmitting: boolean;
  onEmailLogin: (email: string, password: string) => void;
  onGoogleLogin: () => void;
}

/**
 * Editorial sign-in form for `/admin` following autofill and accessibility best practices.
 */
export function AdminLoginForm({
  error,
  submitting,
  googleSubmitting,
  onEmailLogin,
  onGoogleLogin,
}: AdminLoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const busy = submitting || googleSubmitting;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    onEmailLogin(email, password);
  };

  return (
    <div className="flex-1 flex flex-col justify-end sm:justify-center items-center pt-6 sm:pt-10 pb-0 sm:pb-16 w-full">
      <PaperSheet
        as="section"
        aria-labelledby="admin-login-heading"
        padding="editorial"
        className="max-w-md w-full sm:flex-none! sm:rounded-b-[var(--ds-radius-md)]! sm:border-b!"
      >
        <div className="flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-accent-text)">
              Admin Portal
            </span>
            <h1
              id="admin-login-heading"
              className="ds-font-serif text-3xl font-semibold tracking-tight text-(--ds-ink-primary) m-0"
            >
              Sign In
            </h1>
            <p className="ds-font-sans text-sm text-(--ds-ink-muted) m-0">
              Authorized administrators only.
            </p>
          </header>

          <Divider variant="hairline" />

          {error && (
            <Callout variant="error" title="Authentication error">
              {error}
            </Callout>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="admin-email"
              name="email"
              type="email"
              label="Email"
              placeholder="name@example.com"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy}
              required
            />

            <Input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              label="Password"
              placeholder="Enter password"
              autoComplete="current-password"
              enterKeyHint="done"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
              required
              trailingSlot={
                <IconButton
                  label={showPassword ? "Hide password" : "Show password"}
                  icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  pressed={showPassword}
                  disabled={busy}
                  onClick={() => setShowPassword((prev) => !prev)}
                />
              }
            />

            <Button
              type="submit"
              variant="primary"
              isLoading={submitting}
              disabled={googleSubmitting}
              className="mt-2 w-full"
            >
              Sign In
            </Button>
          </form>

          <Divider label="or" />

          <Button
            type="button"
            variant="secondary"
            isLoading={googleSubmitting}
            disabled={submitting}
            onClick={onGoogleLogin}
            className="w-full"
          >
            Sign in with Google
          </Button>
        </div>
      </PaperSheet>
    </div>
  );
}
