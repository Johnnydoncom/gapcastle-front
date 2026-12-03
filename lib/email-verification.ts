import { signOut } from "next-auth/react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://gapcastle.test/api/v1";

export const VERIFY_EMAIL_PATH = "/account/verify-email";

/** What `/user`, login and the verification endpoints report. */
export interface EmailVerificationStatus {
  email_verified: boolean;
  email_verified_at: string | null;
  /**
   * Older accounts only: when withdrawals start to need a verified email.
   * Null for new sign-ups, who must verify before they move any money.
   */
  email_verification_deadline: string | null;
}

/**
 * The API refused a payment, funding, withdrawal or identity check because
 * the email is not verified yet (`code: "email_unverified"`).
 */
export class EmailUnverifiedError extends Error {
  constructor(message = "Verify your email address to continue.") {
    super(message);
    this.name = "EmailUnverifiedError";
  }
}

/**
 * Throw an EmailUnverifiedError when a response body is that refusal, after
 * sending the user to verify (and back here when they are done).
 */
export function assertEmailVerified(body: { code?: unknown; message?: string } | null | undefined) {
  if (body?.code !== "email_unverified") return;

  if (typeof window !== "undefined" && window.location.pathname !== VERIFY_EMAIL_PATH) {
    const next = window.location.pathname + window.location.search;
    window.location.assign(`${VERIFY_EMAIL_PATH}?next=${encodeURIComponent(next)}`);
  }

  throw new EmailUnverifiedError(body.message);
}

/**
 * Call an /auth/email endpoint. Throws an Error carrying the API's message
 * (wrong code, wait before resending) when refused.
 */
export async function emailVerificationRequest(
  token: string,
  path: "/verification-code" | "/verify",
  body?: Record<string, string>,
): Promise<{ message: string; data: EmailVerificationStatus | null }> {
  const res = await fetch(`${API_URL}/auth/email${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);

  if (res.status === 401) {
    if (typeof window !== "undefined") signOut({ callbackUrl: "/login" });
    throw new Error("Session expired. Please log in again.");
  }

  if (!res.ok) {
    const firstFieldError = data?.errors ? (Object.values(data.errors).flat()[0] as string | undefined) : undefined;
    throw new Error(
      firstFieldError
        || data?.message
        || (res.status === 429 ? "Too many attempts. Please wait a minute and try again." : "Something went wrong. Please try again."),
    );
  }

  return { message: data?.message ?? "", data: data?.data ?? null };
}

/** A same-site path to return to, never an outside URL. */
export function safeNextPath(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}
