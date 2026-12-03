"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MailWarning } from "lucide-react";
import { useProfile } from "@/hooks/useGapcastle";
import { VERIFY_EMAIL_PATH } from "@/lib/email-verification";

const formatDeadline = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

/**
 * Asks an unverified customer to verify their email. New sign-ups cannot move
 * money until they do; older accounts can, and only need it to keep
 * withdrawing after their deadline.
 */
export function EmailVerificationBanner() {
  const pathname = usePathname();
  const { data: profile } = useProfile();
  if (!profile || profile.email_verified !== false || pathname === VERIFY_EMAIL_PATH) return null;

  const deadline: string | null = profile.email_verification_deadline ?? null;
  // One wording for before and after the deadline, so no clock is read while rendering.
  const message = deadline === null
    ? "Verify your email to start paying bills and funding your wallet."
    : `Verify your email to keep withdrawing from your wallet. It's required from ${formatDeadline(deadline)}.`;

  return (
    <div role="status" className="mb-4 flex items-center gap-3 rounded-2xl bg-amber-50 p-3 text-amber-900 ring-1 ring-inset ring-amber-200 sm:p-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100">
        <MailWarning className="h-5 w-5" />
      </span>
      <p className="min-w-0 flex-1 text-sm leading-snug">{message}</p>
      <Link prefetch={false}
        href={`${VERIFY_EMAIL_PATH}?next=${encodeURIComponent(pathname ?? "/account")}`}
        className="pressable inline-flex h-9 shrink-0 items-center rounded-full bg-amber-900 px-3.5 text-xs font-semibold text-white hover:bg-amber-800"
      >
        Verify
      </Link>
    </div>
  );
}
