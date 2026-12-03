"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CheckCircle2, LifeBuoy, Loader2, ShieldCheck, User, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioCard, RadioCardGroup } from "@/components/ui/RadioCardGroup";
import { fetchApi, useKycStatus, useProfile, type IdentityStatus } from "@/hooks/useGapcastle";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type AccountType = "individual" | "business";

const STEPS = ["Account type", "Your BVN", "Done"] as const;

/** Only return to pages inside the account area. */
function safeNext(next: string | null): string | null {
  return next && next.startsWith("/account/") && !next.startsWith("//") ? next : null;
}

function firstError(body: unknown, fallback: string): string {
  const data = body as { errors?: Record<string, string[]>; message?: string } | null;
  const fieldError = data?.errors ? Object.values(data.errors).flat()[0] : undefined;
  return fieldError || data?.message || fallback;
}

/**
 * Platform KYC by BVN (Zeeh). Individuals and agents verify their BVN; a
 * registered business verifies its CAC registration and then its
 * representative's BVN. The BVN must carry the profile's surname and first
 * name, the date of birth entered here, and the account phone. The answer
 * comes back at once.
 */
export function IdentityOnboarding() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { data: session } = useSession();
  const token = session?.accessToken as string | undefined;
  const qc = useQueryClient();
  const { data: kyc, isLoading } = useKycStatus();
  const { data: profile } = useProfile();
  const identity = kyc?.identity;

  const [step, setStep] = useState<1 | 2>(1);
  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [companyType, setCompanyType] = useState("RC");
  const [rcNumber, setRcNumber] = useState("");
  const [bvn, setBvn] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // The profile details the BVN is checked against. Editable here only
  // while still unconfirmed (customers from before names were split, or no phone).
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [phone, setPhone] = useState("");
  // Prefilled once per profile load (state adjusted while rendering, not in an effect).
  const [prefilledFrom, setPrefilledFrom] = useState<unknown>(null);
  if (profile && profile !== prefilledFrom) {
    setPrefilledFrom(profile);
    setLastName(profile.name_parts?.last_name ?? "");
    setFirstName(profile.name_parts?.first_name ?? "");
    setMiddleName(profile.name_parts?.middle_name ?? "");
    setPhone(profile.phone ?? "");
  }

  const namesNeedConfirming = profile ? !profile.name_parts_confirmed : false;
  const phoneNeeded = profile ? !/^0\d{10}$/.test(String(profile.phone ?? "").replace(/\D/g, "").replace(/^234/, "0")) : false;
  const profileNeedsSaving = namesNeedConfirming || phoneNeeded;

  const businessReady = accountType === "individual" || rcNumber.trim().length > 0;
  const profileReady = !profileNeedsSaving || (firstName.trim() && lastName.trim() && /^0\d{10}$/.test(phone.trim()));
  const canSubmit = bvn.length === 11 && !!dateOfBirth && consent && businessReady && !!profileReady && !submitting;

  /** Confirm the split name / add the phone before the BVN check reads them. */
  const saveProfile = async () => {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://gapcastle.test/api/v1";
    const res = await fetch(`${API_URL.replace("/v1", "")}/user`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        first_name: firstName.trim(),
        middle_name: middleName.trim() || null,
        last_name: lastName.trim(),
        phone: phone.trim(),
      }),
    });
    if (res.status === 401) {
      signOut({ callbackUrl: "/login" });
      throw new Error("Session expired. Please log in again.");
    }
    if (!res.ok) throw new Error(firstError(await res.json().catch(() => null), "We couldn't save your profile."));
    await qc.invalidateQueries({ queryKey: ["profile"] });
  };

  const submit = async () => {
    if (!token || !canSubmit) return;
    setSubmitting(true);
    try {
      if (profileNeedsSaving) await saveProfile();

      const res = await fetchApi("/kyc/identity", token, {
        method: "POST",
        body: JSON.stringify({
          account_type: accountType,
          bvn,
          date_of_birth: dateOfBirth,
          consent,
          ...(accountType === "business" ? { rc_number: rcNumber, company_type: companyType } : {}),
        }),
      });
      const status: IdentityStatus | undefined = res?.data;
      if (status?.status === "verified") {
        toast.success("You're verified! Every service is now open to you.");
        qc.invalidateQueries({ queryKey: ["profile"] });
      } else if (status?.failure_reason) {
        toast.error(status.failure_reason);
        setBvn("");
        setConsent(false);
      }
      await qc.invalidateQueries({ queryKey: ["kyc"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "We couldn't check your BVN. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !kyc) {
    return (
      <Shell>
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      </Shell>
    );
  }

  if (kyc.verified ?? kyc.status === "verified") {
    return (
      <Shell>
        <VerifiedCard identity={identity} bvnName={kyc.verified_name} bvnLast4={kyc.bvn_last4} next={next} />
      </Shell>
    );
  }

  if (!identity?.enabled) {
    return (
      <Shell>
        <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
          <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-3 text-lg font-semibold">BVN verification isn&apos;t available right now</h2>
          <p className="mt-1 text-sm text-muted-foreground">Please check back soon.</p>
          <Button variant="outline" className="mt-5" onClick={() => router.push("/account")}>Back to dashboard</Button>
        </div>
      </Shell>
    );
  }

  if (identity.attempts_remaining === 0) {
    return (
      <Shell>
        <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
          <LifeBuoy className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-3 text-lg font-semibold">Let&apos;s finish this together</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            You&apos;ve used all {identity.max_attempts} verification attempts. Our support team can check what went wrong and help you finish.
          </p>
          {identity.failure_reason && <p className="mx-auto mt-4 max-w-sm rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">Last attempt: {identity.failure_reason}</p>}
          <Button asChild className="mt-5"><Link prefetch={false} href="/account/support">Contact support</Link></Button>
        </div>
      </Shell>
    );
  }

  const showProblem = (identity.status === "failed" || identity.status === "revoked") && identity.failure_reason;

  return (
    <Shell>
      <Stepper current={step} />

      {showProblem && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div>
            <p className="font-medium text-destructive">We couldn&apos;t verify you last time</p>
            <p className="mt-0.5 text-muted-foreground">{identity.failure_reason}</p>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5 rounded-2xl border bg-card p-6 shadow-card">
          <div>
            <h2 className="font-semibold">Who are you verifying as?</h2>
            <p className="text-sm text-muted-foreground">Choose the option that describes how you use GapCastle.</p>
          </div>
          <RadioCardGroup value={accountType} onValueChange={(v) => setAccountType(v as AccountType)} className="sm:grid-cols-2">
            <RadioCard value="individual" className="p-4">
              <User className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Individual or agent</p>
              <p className="text-xs text-muted-foreground">Including freelancers and unregistered businesses. Verify with your BVN.</p>
            </RadioCard>
            <RadioCard value="business" className="p-4">
              <Building2 className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Registered business</p>
              <p className="text-xs text-muted-foreground">Registered with the CAC. We check the business, then your BVN as its representative.</p>
            </RadioCard>
          </RadioCardGroup>
          <div className="flex justify-end">
            <Button onClick={() => setStep(2)}>Continue <ArrowRight className="ml-1 h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <form className="space-y-6 rounded-2xl border bg-card p-6 shadow-card" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {accountType === "business" && (
            <section className="space-y-4">
              <div>
                <h2 className="font-semibold">Business registration</h2>
                <p className="text-sm text-muted-foreground">As shown on your CAC certificate.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
                <div className="space-y-2">
                  <Label htmlFor="company-type">Registration type</Label>
                  <NativeSelect id="company-type" value={companyType} onChange={(e) => setCompanyType(e.target.value)} className="w-full">
                    <NativeSelectOption value="RC">RC: Limited company</NativeSelectOption>
                    <NativeSelectOption value="BN">BN: Business name</NativeSelectOption>
                    <NativeSelectOption value="IT">IT: Incorporated trustees</NativeSelectOption>
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rc-number">Registration number</Label>
                  <Input id="rc-number" inputMode="numeric" autoComplete="off" placeholder="e.g. 1261103" value={rcNumber}
                    onChange={(e) => setRcNumber(e.target.value.replace(/[^0-9]/g, "").slice(0, 12))} />
                </div>
              </div>
            </section>
          )}

          <section className="space-y-4">
            <div>
              <h2 className="font-semibold">{accountType === "business" ? "Your details, as the business representative" : "Your details"}</h2>
              <p className="text-sm text-muted-foreground">These must match your BVN record exactly.</p>
            </div>

            {profileNeedsSaving ? (
              <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="text-sm text-amber-900">
                  {namesNeedConfirming
                    ? "Confirm how your name is split, exactly as on your BVN. Once saved, your surname can't be changed."
                    : "Add the phone number linked to your BVN."}
                </p>
                {namesNeedConfirming && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="last-name">Last name (surname)</Label>
                      <Input id="last-name" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="first-name">First name</Label>
                        <Input id="first-name" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="middle-name">Middle name <span className="font-normal text-muted-foreground">(optional)</span></Label>
                        <Input id="middle-name" autoComplete="additional-name" value={middleName} onChange={(e) => setMiddleName(e.target.value)} />
                      </div>
                    </div>
                  </>
                )}
                {phoneNeeded && (
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone linked to your BVN</Label>
                    <Input id="phone" type="tel" inputMode="numeric" placeholder="08012345678" value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))} />
                  </div>
                )}
              </div>
            ) : (
              <dl className="grid gap-3 rounded-xl bg-muted/40 p-4 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-muted-foreground">Name</dt><dd className="font-medium">{profile?.name}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Phone</dt><dd className="font-medium">{profile?.phone}</dd></div>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Not the name or phone on your BVN?{" "}
                  <Link prefetch={false} href="/account/settings" className="font-medium text-primary underline-offset-2 hover:underline">Update your profile</Link>{" "}
                  (your surname can only be corrected by support).
                </p>
              </dl>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="bvn">Bank Verification Number (BVN)</Label>
                <Input id="bvn" inputMode="numeric" autoComplete="off" maxLength={11} placeholder="11 digits" value={bvn}
                  onChange={(e) => setBvn(e.target.value.replace(/\D/g, "").slice(0, 11))} />
                <p className="text-xs text-muted-foreground">Dial *565*0# from the phone linked to your bank account.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dob">Date of birth</Label>
                <Input id="dob" type="date" max={new Date().toISOString().slice(0, 10)} value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
                <p className="text-xs text-muted-foreground">As registered on your BVN.</p>
              </div>
            </div>
          </section>

          <label htmlFor="identity-consent" className="flex cursor-pointer items-start gap-3 text-sm">
            <Checkbox id="identity-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
            <span className="text-muted-foreground">
              I agree to GapCastle checking my BVN{accountType === "business" ? " and my business's CAC registration" : ""} with
              our verification partner, to confirm my name, date of birth and phone number. My BVN itself is never stored.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="ghost" onClick={() => setStep(1)} disabled={submitting}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">{identity.attempts_remaining} of {identity.max_attempts} attempts left</span>
              <Button type="submit" disabled={!canSubmit}>
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking your BVN…</> : <>Verify my BVN <ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            </div>
          </div>
        </form>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold">Verify your identity</h1>
          <p className="text-sm text-muted-foreground">
            It takes about a minute and unlocks Credit Reports, KYC Verification and every other service.
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Stepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="flex items-center gap-2 text-xs sm:text-sm">
      {STEPS.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
              done && "border-primary bg-primary text-primary-foreground",
              active && "border-primary text-primary",
              !done && !active && "text-muted-foreground",
            )}>
              {done ? <CheckCircle2 className="h-4 w-4" /> : number}
            </span>
            <span className={cn("truncate", active ? "font-medium" : "text-muted-foreground")}>{label}</span>
            {number < STEPS.length && <span className="hidden h-px flex-1 bg-border sm:block" />}
          </li>
        );
      })}
    </ol>
  );
}

function VerifiedCard({ identity, bvnName, bvnLast4, next }: { identity?: IdentityStatus; bvnName: string | null; bvnLast4: string | null; next: string | null }) {
  const router = useRouter();
  const viaIdentity = identity?.method === "identity";
  const name = viaIdentity ? identity?.verified_name : bvnName;
  const last4 = viaIdentity ? identity?.id_last4 : bvnLast4;

  return (
    <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <BadgeCheck className="h-7 w-7" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">You&apos;re verified</h2>
      {name && <p className="mt-1 text-sm">{name}</p>}
      {viaIdentity && identity?.business_name && (
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Building2 className="h-3.5 w-3.5" /> Verified business: {identity.business_name}
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {last4 ? `BVN ending ${last4}` : "Identity verified"}{identity?.verified_at ? ` · ${formatDate(identity.verified_at)}` : ""}
      </p>
      <p className="mx-auto mt-4 max-w-sm text-sm text-muted-foreground">Every service on GapCastle is open to you, including Credit Reports and KYC Verification.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {next ? (
          <Button onClick={() => router.push(next)}>Continue <ArrowRight className="ml-1 h-4 w-4" /></Button>
        ) : (
          <Button onClick={() => router.push("/account/services")}>Explore services</Button>
        )}
      </div>
    </div>
  );
}
