import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useProfile } from "@/hooks/useGapcastle";
import { VERIFY_EMAIL_PATH } from "@/lib/email-verification";

/**
 * Sends a customer to verify their email before they start a payment or
 * withdrawal the API would refuse, instead of after they have typed their PIN.
 *
 * `spend` (paying, funding, moving rewards) is blocked for new sign-ups only;
 * `withdraw` also for older accounts once their deadline has passed. While the
 * profile is still loading the action is allowed; the API checks it anyway.
 *
 * @returns `ensureEmailVerified(action)`: true to carry on, false after redirecting.
 */
export function useEmailVerificationGate() {
  const router = useRouter();
  const { data: profile } = useProfile();

  return useCallback(
    (action: "spend" | "withdraw" = "spend"): boolean => {
      if (!profile || profile.email_verified !== false) return true;

      const deadline: string | null = profile.email_verification_deadline ?? null;
      const blocked = deadline === null || (action === "withdraw" && new Date(deadline).getTime() <= Date.now());

      if (!blocked) return true;

      toast.info(action === "withdraw" ? "Verify your email address before you withdraw." : "Verify your email address to continue.");
      const next = window.location.pathname + window.location.search;
      router.push(`${VERIFY_EMAIL_PATH}?next=${encodeURIComponent(next)}`);

      return false;
    },
    [profile, router],
  );
}
