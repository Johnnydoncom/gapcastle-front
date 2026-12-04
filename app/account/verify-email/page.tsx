"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useProfile } from "@/hooks/useGapcastle";
import { emailVerificationRequest, safeNextPath } from "@/lib/email-verification";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

function VerifyEmail() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const { data: session } = useSession();
  const token = session?.accessToken;
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useProfile();

  // Sign-up has just emailed a code; anywhere else the customer asks for one.
  const [sent, setSent] = useState(params.get("sent") === "1");
  const [cooldown, setCooldown] = useState(params.get("sent") === "1" ? RESEND_SECONDS : 0);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const email: string = profile?.email ?? session?.user?.email ?? "your email";
  const alreadyVerified = done || profile?.email_verified === true;

  const sendCode = async () => {
    if (!token) return;
    setSending(true);
    setError(null);
    try {
      const { message } = await emailVerificationRequest(token, "/verification-code");
      setSent(true);
      setCode("");
      setCooldown(RESEND_SECONDS);
      toast.success(message || `Code sent to ${email}.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const verify = async (value: string) => {
    if (!token || value.length !== CODE_LENGTH || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      await emailVerificationRequest(token, "/verify", { code: value });
      setDone(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
        queryClient.invalidateQueries({ queryKey: ["virtualAccount"] }),
      ]);
      toast.success("Your email is verified.");
      router.replace(next);
    } catch (e) {
      setError((e as Error).message);
      setCode("");
    } finally {
      setVerifying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (alreadyVerified) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm sm:p-8">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
        <h1 className="mt-4 text-xl font-bold">Your email is verified</h1>
        <p className="mt-1 text-sm text-muted-foreground">{email}</p>
        <Button className="mt-6 w-full" onClick={() => router.replace(next)}>Continue</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <MailCheck className="h-7 w-7" />
      </span>
      <h1 className="mt-4 text-center text-xl font-bold">Verify your email</h1>

      {sent ? (
        <>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Enter the 6-digit code we sent to <span className="font-semibold text-foreground">{email}</span>.
            Check your spam folder if you can&apos;t find it.
          </p>

          <form
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              verify(code);
            }}
          >
            <label htmlFor="email-code" className="sr-only">Verification code</label>
            <InputOTP
              id="email-code"
              maxLength={CODE_LENGTH}
              value={code}
              onChange={(v) => {
                setCode(v.replace(/\D/g, ""));
                setError(null);
              }}
              onComplete={verify}
              autoFocus
              disabled={verifying}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="^[0-9]*$"
              containerClassName="justify-center"
            >
              <InputOTPGroup>
                {Array.from({ length: CODE_LENGTH }, (_, i) => (
                  <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg sm:w-12" />
                ))}
              </InputOTPGroup>
            </InputOTP>

            {error && <p role="alert" className="mt-3 text-center text-sm text-destructive">{error}</p>}

            <Button type="submit" className="mt-6 w-full" disabled={code.length !== CODE_LENGTH || verifying}>
              {verifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Verify email
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Didn&apos;t get it?{" "}
            {cooldown > 0 ? (
              <span>Resend in {cooldown}s</span>
            ) : (
              <button type="button" onClick={sendCode} disabled={sending} className="font-semibold text-primary hover:underline disabled:opacity-60">
                {sending ? "Sending..." : "Resend code"}
              </button>
            )}
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            We&apos;ll email a 6-digit code to <span className="font-semibold text-foreground">{email}</span> to confirm
            it&apos;s yours. This keeps your wallet, receipts and password resets going to the right inbox.
          </p>
          <Button className="mt-6 w-full" onClick={sendCode} disabled={sending || !token}>
            {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send code
          </Button>
        </>
      )}

      <p className="mt-6 border-t pt-4 text-center text-xs text-muted-foreground">
        Wrong email address?{" "}
        <Link prefetch={false} href="/account/support/new" className="font-semibold text-primary hover:underline">Contact support</Link>{" "}
        to change it.
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmail />
    </Suspense>
  );
}
