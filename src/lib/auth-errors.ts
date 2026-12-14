/**
 * Turns Supabase auth errors into short, user-facing sentences.
 *
 * The raw messages are written for developers, so known cases are mapped to
 * friendly copy. Anything unrecognised falls back to a safe generic sentence
 * (or the original message when it is already readable).
 */

interface AuthErrorLike {
  code?: string;
  message?: string;
}

const BY_CODE: Record<string, string> = {
  invalid_credentials: "That email and password don't match an account. Check them and try again.",
  email_not_confirmed: "Confirm your email first — check your inbox for the confirmation link.",
  email_exists: "An account with this email already exists. Try signing in instead.",
  user_already_exists: "An account with this email already exists. Try signing in instead.",
  weak_password: "Choose a stronger password with at least 6 characters.",
  over_email_send_rate_limit: "Too many emails requested just now. Wait a minute and try again.",
  over_request_rate_limit: "Too many attempts just now. Wait a minute and try again.",
  same_password: "Your new password must be different from the current one.",
  validation_failed: "Please check the details you entered and try again.",
  session_not_found: "Your session has expired. Sign in again to continue.",
  otp_expired: "That link is invalid or has expired. Request a new one.",
};

const BY_MESSAGE_FRAGMENT: ReadonlyArray<readonly [string, string]> = [
  [
    "invalid login credentials",
    "That email and password don't match an account. Check them and try again.",
  ],
  ["email not confirmed", "Confirm your email first — check your inbox for the confirmation link."],
  ["already registered", "An account with this email already exists. Try signing in instead."],
  ["already been registered", "An account with this email already exists. Try signing in instead."],
  ["should be at least", "Choose a password with at least 6 characters."],
  ["unable to validate email", "That email address doesn't look valid."],
  ["signups not allowed", "New sign-ups are temporarily disabled."],
  ["signup is disabled", "New sign-ups are temporarily disabled."],
  ["for security purposes", "Too many attempts just now. Wait a minute and try again."],
  ["expired or is invalid", "That link is invalid or has expired. Request a new one."],
  ["auth session missing", "Your session has expired. Sign in again to continue."],
  [
    "failed to fetch",
    "Can't reach the authentication server. Check your connection and try again.",
  ],
  ["network", "Can't reach the authentication server. Check your connection and try again."],
];

const GENERIC = "Something went wrong while talking to authentication. Please try again.";

function messageOf(error: AuthErrorLike | string): string {
  if (typeof error === "string") {
    return error;
  }
  return typeof error.message === "string" ? error.message : "";
}

export function describeAuthError(error: unknown): string {
  if (error == null) {
    return GENERIC;
  }

  const code = typeof error === "object" && "code" in error ? String(error["code"] ?? "") : "";
  if (code && BY_CODE[code]) {
    return BY_CODE[code];
  }

  const raw = messageOf(error as AuthErrorLike | string).trim();
  const lower = raw.toLowerCase();

  for (const [fragment, friendly] of BY_MESSAGE_FRAGMENT) {
    if (lower.includes(fragment)) {
      return friendly;
    }
  }

  return raw.length > 0 ? raw : GENERIC;
}
