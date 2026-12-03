"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";
import { IDLE_TIMEOUT_MS } from "@/lib/session-policy";

const SIGNED_OUT_NOTICES: Record<string, string> = {
  idle: `You were signed out after ${IDLE_TIMEOUT_MS / 60_000} minutes of inactivity. Please sign in again.`,
  expired: "Your session has expired. Please sign in again.",
};

/** Why the user was sent here, when the session ended on its own. */
function SignedOutNotice() {
  const notice = SIGNED_OUT_NOTICES[useSearchParams().get("reason") ?? ""];
  if (!notice) return null;
  return <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{notice}</p>;
}

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await signIn("credentials", {
      redirect: false,
      email,
      password,
    });
    setLoading(false);

    if (res?.error) {
      toast.error("Invalid email or password");
      return;
    }
    toast.success("Welcome back!");
    router.push("/account");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/30 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Link prefetch={false} href="/"><Logo /></Link></div>
        <div className="rounded-2xl border bg-card p-8 shadow-card">
          <h1 className="text-2xl font-bold text-center">Welcome back</h1>
          <p className="mt-1 text-sm text-muted-foreground text-center">Sign in to your Gap Castle account</p>
          {/* useSearchParams needs a Suspense boundary on a prerendered page. */}
          <Suspense fallback={null}><SignedOutNotice /></Suspense>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link prefetch={false} href="/forgot-password" className="text-xs text-muted-foreground hover:text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <PasswordInput id="password" required minLength={6} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            New to GapCastle? <Link prefetch={false} href="/signup" className="font-medium text-primary hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
