import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema, webPageSchema } from "@/lib/structured-data";
import { SectionHeader } from "@/components/SectionHeader";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import {
  ArrowRight, BadgeCheck, Banknote, Bell, Check, CheckCircle2, Droplets, Flame, Gift, GraduationCap, Headphones,
  History, Landmark, Lightbulb, Lock, Phone, Receipt, ScanFace, Search, ShieldCheck, Smartphone, Timer, Tv,
  UserCheck, Users, Wallet, Wifi, Zap,
} from "lucide-react";

const FEATURES_TITLE = "Features — Smart Wallet, Rewards & Instant Bill Payments";
const FEATURES_DESCRIPTION =
  "Explore Gap Castle features: a wallet with its own account number, verified meter and smartcard checks, cashback and referral rewards, saved recipients, shareable receipts, a transaction PIN and an installable app.";

export const metadata: Metadata = pageMetadata({ title: FEATURES_TITLE, description: FEATURES_DESCRIPTION, path: "/features" });

const jumpLinks = [
  { href: "#pay", label: "Pay bills" },
  { href: "#wallet", label: "Wallet" },
  { href: "#verified", label: "Verified" },
  { href: "#rewards", label: "Rewards" },
  { href: "#security", label: "Security" },
  { href: "#app", label: "Get the app" },
];

const billTiles = [
  { icon: Phone, label: "Airtime", tint: "from-blue-400 to-blue-600" },
  { icon: Wifi, label: "Data", tint: "from-emerald-400 to-emerald-600" },
  { icon: Lightbulb, label: "Electricity", tint: "from-amber-400 to-orange-500" },
  { icon: Tv, label: "Cable TV", tint: "from-purple-400 to-purple-600" },
  { icon: Wifi, label: "Internet", tint: "from-sky-400 to-sky-600" },
  { icon: GraduationCap, label: "Exam PINs", tint: "from-pink-400 to-rose-500" },
  { icon: ShieldCheck, label: "Insurance", tint: "from-indigo-400 to-indigo-600" },
  { icon: Droplets, label: "Water", tint: "from-cyan-400 to-cyan-600" },
  { icon: Flame, label: "Gas", tint: "from-red-400 to-orange-600" },
  { icon: Landmark, label: "Collections", tint: "from-slate-500 to-slate-700" },
];

const spotlights = [
  {
    id: "wallet",
    eyebrow: "Smart wallet",
    title: "Your own account number. Fund once, pay anything.",
    text: "Every wallet comes with a dedicated account number. Send money to it from any Nigerian bank and your balance is ready for every bill. Any deposit fee is shown before you pay.",
    points: ["Top up by bank transfer, any time", "Pay any bill from one balance", "Withdraw to your own bank account"],
    icon: Wallet,
  },
  {
    id: "verified",
    eyebrow: "Verified before you pay",
    title: "See the name on the meter before money moves.",
    text: "For electricity and cable TV, we look up the meter or smartcard with the biller and show you the registered name first. For airtime and data, we detect the network from the number.",
    points: ["Meter and smartcard name check", "Automatic MTN, Airtel, Glo and 9mobile detection", "Every amount and fee shown before you confirm"],
    icon: UserCheck,
  },
  {
    id: "rewards",
    eyebrow: "Rewards",
    title: "Get something back for paying bills.",
    text: "Eligible payments earn cashback in your rewards balance, and you earn a bonus when a friend you invite makes their first qualifying payment. Move your rewards into your wallet whenever you like.",
    points: ["Cashback on eligible payments", "Referral bonus for every friend who qualifies", "Full history of every reward earned"],
    icon: Gift,
  },
  {
    id: "security",
    eyebrow: "Security",
    title: "Built to keep your money where it belongs.",
    text: "Payments and transfers need your transaction PIN. Inactive sessions sign out automatically, and money can only be withdrawn to a verified bank account in your own name.",
    points: ["Transaction PIN on every payment and transfer", "Automatic sign-out when you're inactive", "Withdrawals only to your own verified account"],
    icon: Lock,
  },
] as const;

const extras = [
  { icon: Users, title: "Saved recipients", text: "Numbers, meters and smartcards you pay are saved, so the next payment is one tap away." },
  { icon: Receipt, title: "Shareable receipts", text: "Print, download or share a receipt for every payment — including tokens and PINs." },
  { icon: Search, title: "Searchable history", text: "Find any payment fast with search and filters by type and status." },
  { icon: Zap, title: "Delivered in seconds", text: "Most airtime, data and token purchases complete in seconds." },
  { icon: ScanFace, title: "Proof-of-address receipts", text: "Electricity receipts carry the name and address confirmed by the biller." },
  { icon: Headphones, title: "Human support", text: "Open a support ticket in the app, or reach our team on WhatsApp, email and phone." },
];

/** A tiny phone-shaped preview of the app, drawn in CSS. */
function PhonePreview() {
  return (
    <div className="relative mx-auto w-[260px] sm:w-[290px]">
      <div className="absolute -inset-6 rounded-[3rem] bg-primary/20 blur-3xl" aria-hidden />
      <div className="relative rounded-[2.6rem] border-[10px] border-slate-900 bg-slate-50 shadow-2xl">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-900" aria-hidden />
        <div className="overflow-hidden rounded-[2rem] px-3.5 pb-4 pt-9">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-[10px] font-bold text-white">A</span>
            <div className="leading-tight">
              <p className="text-[8px] text-slate-500">Welcome back</p>
              <p className="text-[11px] font-bold">Hi, Ada</p>
            </div>
            <Bell className="ml-auto h-3.5 w-3.5 text-slate-400" aria-hidden />
          </div>
          <div className="mt-3 rounded-2xl gradient-wallet p-3 text-white">
            <p className="text-[8px] uppercase tracking-wider opacity-75">Wallet balance</p>
            <p className="mt-0.5 text-lg font-bold">₦48,250.00</p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {["Add money", "Transfer", "Pay bills"].map((a) => (
                <span key={a} className="rounded-lg bg-white/15 py-1.5 text-center text-[7.5px] font-semibold">{a}</span>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[9px] font-semibold">Quick pay</p>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {billTiles.slice(0, 8).map(({ icon: Icon, label, tint }) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <span className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br text-white ${tint}`}><Icon className="h-3.5 w-3.5" aria-hidden /></span>
                <span className="text-[7px] font-medium text-slate-600">{label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100"><CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden /></span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[9px] font-semibold">Electricity token delivered</p>
              <p className="text-[7.5px] text-slate-500">Just now · Receipt ready</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Small illustration for each spotlight, so phones get a visual, not just text. */
function SpotlightArt({ id }: { id: (typeof spotlights)[number]["id"] }) {
  if (id === "wallet") {
    return (
      <div className="rounded-3xl gradient-wallet p-5 text-white shadow-elegant">
        <p className="text-[11px] uppercase tracking-wider opacity-70">Fund your wallet</p>
        <p className="mt-3 text-xs opacity-75">Account number</p>
        <p className="font-mono text-2xl font-bold tracking-widest">•••• ••• 042</p>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-sm">
          <span className="opacity-80">Bank transfer</span>
          <span className="flex items-center gap-1 font-semibold"><Banknote className="h-4 w-4" aria-hidden /> Instant credit</span>
        </div>
      </div>
    );
  }
  if (id === "verified") {
    return (
      <div className="rounded-3xl border bg-card p-5 shadow-card">
        <p className="text-xs text-muted-foreground">Meter number</p>
        <p className="mt-1 font-mono text-lg font-semibold tracking-wider">0123 4567 890</p>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-success/10 p-3">
          <BadgeCheck className="h-6 w-6 shrink-0 text-success" aria-hidden />
          <div className="leading-tight">
            <p className="text-sm font-semibold">Name confirmed by biller</p>
            <p className="text-xs text-muted-foreground">Check it&apos;s right, then pay</p>
          </div>
        </div>
      </div>
    );
  }
  if (id === "rewards") {
    return (
      <div className="rounded-3xl border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Rewards balance</p>
          <Gift className="h-5 w-5 text-success" aria-hidden />
        </div>
        <div className="mt-4 space-y-2.5">
          {[
            { t: "Cashback", s: "Eligible bill payment" },
            { t: "Referral bonus", s: "A friend made their first payment" },
          ].map((r) => (
            <div key={r.t} className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success/15"><Check className="h-4 w-4 text-success" aria-hidden /></span>
              <div className="leading-tight">
                <p className="text-sm font-semibold">{r.t}</p>
                <p className="text-xs text-muted-foreground">{r.s}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-3xl border bg-card p-5 text-center shadow-card">
      <p className="text-sm font-semibold">Enter your transaction PIN</p>
      <div className="mt-4 flex justify-center gap-3" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-4 w-4 rounded-full ${i < 3 ? "gradient-primary" : "border-2 border-border"}`} />
        ))}
      </div>
      <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Timer className="h-3.5 w-3.5" aria-hidden /> Auto sign-out when inactive
      </div>
    </div>
  );
}

export default function Features() {
  return (
    <>
      <JsonLd data={[webPageSchema({ name: FEATURES_TITLE, description: FEATURES_DESCRIPTION, path: "/features" }), breadcrumbSchema([{ name: "Features", path: "/features" }])]} />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 -z-10 gradient-mesh" aria-hidden />
        <div className="absolute inset-0 -z-10 hero-grid" aria-hidden />
        <div className="container grid gap-10 pb-12 pt-8 md:py-20 lg:grid-cols-2 lg:items-center">
          <div className="text-center lg:text-left animate-fade-in-up">
            <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-primary">
              <Smartphone className="h-3.5 w-3.5" aria-hidden /> Features
            </p>
            <h1 className="mt-4 text-[2.25rem] font-bold leading-[1.08] tracking-tight md:text-5xl lg:text-6xl">
              Every bill, sorted in <span className="gradient-text">a few taps</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground md:text-lg lg:mx-0">
              A wallet with its own account number, checks that catch a wrong meter before you pay, rewards for paying,
              and an app that lives on your home screen.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link href="/signup" className="pressable group inline-flex h-12 items-center justify-center gap-2 rounded-2xl gradient-primary px-6 text-sm font-semibold text-primary-foreground shadow-elegant">
                Create free account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <a href="#app" className="pressable inline-flex h-12 items-center justify-center gap-2 rounded-2xl border bg-card px-6 text-sm font-semibold hover:bg-secondary">
                <Smartphone className="h-4 w-4" aria-hidden /> Get the app
              </a>
            </div>
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "150ms" }}>
            <PhonePreview />
          </div>
        </div>
      </section>

      {/* ── Jump chips (swipeable on phones) ─────────────────── */}
      <nav aria-label="On this page" className="sticky top-14 z-30 border-b bg-background/85 backdrop-blur-xl lg:top-16">
        <div className="container no-scrollbar snap-row flex scroll-px-4 gap-2 overflow-x-auto py-3">
          {jumpLinks.map((l) => (
            <a key={l.href} href={l.href} className="pressable shrink-0 rounded-full border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary">
              {l.label}
            </a>
          ))}
        </div>
      </nav>

      {/* ── Pay bills ────────────────────────────────────────── */}
      <section id="pay" className="scroll-mt-32 py-14 md:py-20">
        <div className="container">
          <SectionHeader eyebrow="Pay bills" title="All your bills. One app." subtitle="From an airtime top-up to your electricity token, everything lives in one place." />
        </div>
        <div className="container mt-8 md:mt-12">
          <div className="no-scrollbar snap-row -mx-4 flex scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 lg:gap-4">
            {billTiles.map(({ icon: Icon, label, tint }) => (
              <div key={label} className="flex w-[104px] shrink-0 flex-col items-center gap-2.5 rounded-3xl border bg-card p-4 text-center shadow-card sm:w-auto">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${tint}`}><Icon className="h-5 w-5" aria-hidden /></span>
                <span className="text-xs font-semibold">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Spotlights ───────────────────────────────────────── */}
      <div className="space-y-4 md:space-y-0">
        {spotlights.map((s, i) => {
          const Icon = s.icon;
          return (
            <section key={s.id} id={s.id} className={`scroll-mt-32 py-10 md:py-20 ${i % 2 === 0 ? "bg-secondary/30 md:border-y" : ""}`}>
              <div className="container grid gap-8 md:grid-cols-2 md:items-center lg:gap-16">
                <div className={i % 2 === 1 ? "md:order-2" : ""}>
                  <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
                    <Icon className="h-4 w-4" aria-hidden /> {s.eyebrow}
                  </p>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight md:text-4xl">{s.title}</h2>
                  <p className="mt-3 text-muted-foreground md:text-lg">{s.text}</p>
                  <ul className="mt-5 space-y-2.5">
                    {s.points.map((p) => (
                      <li key={p} className="flex items-start gap-3 text-sm">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15"><Check className="h-3 w-3 text-success" aria-hidden /></span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`mx-auto w-full max-w-sm ${i % 2 === 1 ? "md:order-1" : ""}`}>
                  <SpotlightArt id={s.id} />
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* ── Extras bento ─────────────────────────────────────── */}
      <section className="container py-14 md:py-24">
        <SectionHeader eyebrow="And more" title="The details that save you time" />
        <div className="mt-10 grid grid-cols-2 gap-3 md:mt-12 md:gap-5 lg:grid-cols-3">
          {extras.map(({ icon: Icon, title, text }, i) => (
            <div
              key={title}
              style={{ animationDelay: `${i * 60}ms` }}
              className={`group rounded-3xl border bg-card p-4 shadow-card transition-all hover:-translate-y-1 hover:shadow-elegant animate-fade-in-up md:p-6 ${i === 0 ? "col-span-2 lg:col-span-1" : ""}`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-primary transition-transform group-hover:-rotate-6">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-3 text-sm font-semibold md:mt-4 md:text-base">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground md:text-sm">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Install the app ──────────────────────────────────── */}
      <section id="app" className="container scroll-mt-32">
        <div className="relative overflow-hidden rounded-[2rem] gradient-hero px-6 py-10 text-white md:px-14 md:py-14">
          <div className="pointer-events-none absolute inset-0 hero-dots opacity-20" aria-hidden />
          <div className="relative grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Get the app</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Gap Castle on your home screen</h2>
              <p className="mt-3 max-w-lg text-white/85">
                Install Gap Castle straight from your browser — no app store, no big download. It opens full screen like any other app,
                and updates itself.
              </p>
              <div className="mt-6">
                <InstallAppButton />
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-3 text-sm">
              {[
                { icon: Zap, t: "Opens instantly" },
                { icon: History, t: "Always up to date" },
                { icon: Smartphone, t: "Full-screen app" },
                { icon: Lock, t: "Same secure sign-in" },
              ].map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-2 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="container py-14 text-center md:py-20">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">No subscription. Just pay your bills.</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Sign up in about a minute and see every amount and fee before you confirm a payment.</p>
        <Link href="/signup" className="pressable group mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-2xl gradient-primary px-7 text-sm font-semibold text-primary-foreground shadow-elegant">
          Get started free <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      </section>
    </>
  );
}
