import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeader } from "@/components/SectionHeader";
import { FaqList, type Faq } from "@/components/marketing/FaqList";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { LOAN_PRODUCTS, LOANS_URL, LOAN_CONTACT_URL, type LoanProduct } from "@/lib/loans";
import { breadcrumbSchema, faqSchema, webPageSchema } from "@/lib/structured-data";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Briefcase, Building2, CalendarCheck, CheckCircle2, Clock,
  FileText, GraduationCap, MapPin, MessageCircle, Plane, ShieldCheck, Timer, Zap,
} from "lucide-react";

const LOANS_TITLE = "Loans in Nigeria — School Fees, Travel & Business Loans";
const LOANS_DESCRIPTION =
  "School fee, travel and business loans from Gap Castle, a registered money lender in Ikeja, Lagos. Apply in about five minutes, get a same-day review and funds within 24 hours of approval.";

export const metadata: Metadata = pageMetadata({ title: LOANS_TITLE, description: LOANS_DESCRIPTION, path: "/loans" });

const productIcons: Record<LoanProduct["slug"], typeof GraduationCap> = {
  "school-fee": GraduationCap,
  travel: Plane,
  business: Briefcase,
};

const productStyles: Record<LoanProduct["slug"], { ring: string; chip: string; glow: string }> = {
  "school-fee": { ring: "from-blue-500 to-indigo-600", chip: "bg-blue-50 text-blue-700", glow: "bg-blue-500/20" },
  travel: { ring: "from-sky-400 to-cyan-600", chip: "bg-sky-50 text-sky-700", glow: "bg-sky-500/20" },
  business: { ring: "from-emerald-500 to-teal-600", chip: "bg-emerald-50 text-emerald-700", glow: "bg-emerald-500/20" },
};

const promises = [
  { icon: Timer, value: "~5 min", label: "to apply" },
  { icon: CalendarCheck, value: "Same day", label: "review" },
  { icon: Zap, value: "24 hrs", label: "to funds after approval" },
  { icon: BadgeCheck, value: "Since 2020", label: "registered lender" },
];

const journey = [
  { icon: FileText, title: "Apply online", text: "Pick a loan on gapcastle.com and fill one short form. It takes about five minutes — no documents to upload." },
  { icon: Clock, title: "Talk to your loan officer", text: "We review your application the same working day, and your loan officer tells you exactly which documents your loan needs." },
  { icon: CheckCircle2, title: "Get funded", text: "Once you're approved, funds go out within 24 hours — straight to the school, your travel plan or your account." },
];

const eligibility = [
  "Individuals aged 18 and over",
  "Businesses operating in Nigeria",
  "You can apply in your own name or your company's",
  "Travel loans are open to Nigerians at home and abroad",
];

const faqs: Faq[] = [
  {
    q: "How fast can I get the money?",
    a: "Applications are reviewed the same working day. Once a loan is approved, funds are disbursed within 24 hours — to the school, your travel plan or your account.",
  },
  {
    q: "Who can apply for a Gap Castle loan?",
    a: "Individuals aged 18 and over, and businesses operating in Nigeria. You can apply in your own name or in your company's name.",
  },
  {
    q: "Do you pay school fees directly to the school?",
    a: "Yes. The School Fee Loan is paid directly to the school, so your child's place is secured.",
  },
  {
    q: "How much can my business borrow?",
    a: "We fund businesses directly up to ₦3,000,000 for stock, equipment and working capital. For larger needs, we work with partner banks and finance houses.",
  },
  {
    q: "What documents do I need?",
    a: "It depends on the type of loan and the amount. You don't upload anything with the online form — your loan officer confirms the list after you apply.",
  },
  {
    q: "Can I apply in person?",
    a: `Yes. Visit us at ${SITE.address.full}, ${SITE.hours.weekdays}.`,
  },
  {
    q: "Where do I apply?",
    a: "Loan applications are handled on our main website at gapcastle.com/loans. Choose your loan and complete the short application form there.",
  },
];

/** Outbound link to the loans site, styled as a button. */
function ApplyLink({ href, children, variant = "primary", className = "" }: { href: string; children: React.ReactNode; variant?: "primary" | "light" | "ghost"; className?: string }) {
  const styles = {
    primary: "gradient-primary text-primary-foreground shadow-elegant hover:opacity-95",
    light: "bg-white text-primary shadow-elegant hover:bg-white/90",
    ghost: "border border-white/25 bg-white/10 text-white hover:bg-white/20",
  }[variant];
  return (
    <a href={href} rel="noopener" className={`pressable group inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-semibold transition ${styles} ${className}`}>
      {children}
    </a>
  );
}

export default function Loans() {
  return (
    <>
      <JsonLd
        data={[
          webPageSchema({ name: LOANS_TITLE, description: LOANS_DESCRIPTION, path: "/loans" }),
          breadcrumbSchema([{ name: "Loans", path: "/loans" }]),
          faqSchema(faqs),
        ]}
      />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden gradient-hero text-white">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-20" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl animate-blob" />
        <div className="container relative grid gap-10 py-12 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
          <div className="animate-fade-in-up">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] ring-1 ring-white/20">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Registered money lender
            </p>
            <h1 className="mt-5 text-[2.1rem] font-bold leading-[1.1] tracking-tight md:text-5xl lg:text-6xl">
              School fees due? Trip coming up? Stock running low?
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/85 md:text-lg">
              Gap Castle lends to families, travellers and small businesses across Nigeria. Apply in about five minutes,
              get a decision the same working day, and receive funds within 24 hours of approval.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ApplyLink href={LOANS_URL} variant="light">
                Apply for a loan <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </ApplyLink>
              <ApplyLink href={SITE.whatsappUrl} variant="ghost">
                <MessageCircle className="h-4 w-4" aria-hidden /> Chat with a loan officer
              </ApplyLink>
            </div>
            <p className="mt-4 text-xs text-white/70">You&apos;ll continue on gapcastle.com, where all loan applications are handled.</p>
          </div>

          {/* Journey card: the three real stages, not a fake approval. */}
          <div className="relative mx-auto w-full max-w-sm animate-fade-in-up" style={{ animationDelay: "150ms" }}>
            <div className="absolute -inset-4 rounded-[2rem] bg-white/10 blur-2xl" aria-hidden />
            <div className="relative rounded-[1.75rem] bg-white p-5 text-foreground shadow-2xl">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Your loan, step by step</p>
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success">Fast</span>
              </div>
              <ol className="mt-5 space-y-4">
                {[
                  { t: "Apply online", s: "About 5 minutes" },
                  { t: "Application reviewed", s: "Same working day" },
                  { t: "Funds disbursed", s: "Within 24 hours of approval" },
                ].map((step, i) => (
                  <li key={step.t} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gradient-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
                    <div className="min-w-0 flex-1 border-b pb-3 last:border-0">
                      <p className="text-sm font-semibold">{step.t}</p>
                      <p className="text-xs text-muted-foreground">{step.s}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                {LOAN_PRODUCTS.map((p) => {
                  const Icon = productIcons[p.slug];
                  return (
                    <a key={p.slug} href={p.applyUrl} rel="noopener" className="pressable rounded-2xl bg-secondary/60 px-1 py-3 hover:bg-accent">
                      <Icon className="mx-auto h-5 w-5 text-primary" aria-hidden />
                      <span className="mt-1 block text-[11px] font-semibold leading-tight">{p.name.replace(" Loan", "")}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Promise strip ────────────────────────────────────── */}
      <section className="container -mt-6 relative z-10 md:-mt-8">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border bg-border shadow-card md:grid-cols-4">
          {promises.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex items-center gap-3 bg-card p-4 md:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary"><Icon className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0">
                <p className="text-base font-bold leading-tight md:text-lg">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Products ─────────────────────────────────────────── */}
      <section className="container py-16 md:py-24" id="products">
        <SectionHeader
          eyebrow="Loan products"
          title={<>Three ways to <span className="gradient-text">close the gap</span></>}
          subtitle="Each loan is built around one real need, and the money goes where it's needed."
        />
        <div className="mt-10 grid gap-5 md:mt-14 lg:grid-cols-3">
          {LOAN_PRODUCTS.map((p, i) => {
            const Icon = productIcons[p.slug];
            const style = productStyles[p.slug];
            return (
              <article key={p.slug} style={{ animationDelay: `${i * 90}ms` }} className="group relative flex flex-col overflow-hidden rounded-3xl border bg-card p-6 shadow-card hover-lift animate-fade-in-up">
                <div className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl ${style.glow}`} aria-hidden />
                <div className="relative flex items-start justify-between gap-3">
                  <span className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-transform group-hover:-rotate-6 ${style.ring}`}>
                    <Icon className="h-7 w-7" aria-hidden />
                  </span>
                  <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${style.chip}`}>{p.highlight}</span>
                </div>
                <h3 className="relative mt-5 text-xl font-bold">{p.name}</h3>
                <p className="relative mt-1.5 text-sm text-muted-foreground">{p.tagline}</p>
                <dl className="relative mt-5 space-y-2.5 rounded-2xl bg-secondary/50 p-4 text-sm">
                  {[
                    ["For", p.forWho],
                    ["Covers", p.covers],
                    ["Paid to", p.paidTo],
                    ["Repayment", p.repayment],
                  ].map(([k, v]) => (
                    <div key={k} className="flex gap-3">
                      <dt className="w-20 shrink-0 text-muted-foreground">{k}</dt>
                      <dd className="font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="relative mt-6 flex flex-col gap-2 pt-1 sm:flex-row lg:mt-auto lg:pt-6">
                  <ApplyLink href={p.applyUrl} className="sm:flex-1">
                    {p.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </ApplyLink>
                  <a href={p.detailsUrl} rel="noopener" className="pressable inline-flex h-12 items-center justify-center gap-1 rounded-2xl px-4 text-sm font-semibold text-primary hover:bg-accent">
                    Details <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-xs text-muted-foreground">
          Need more than ₦3,000,000 for your business? We connect larger requests to partner banks and finance houses for term loans,
          overdrafts, invoice discounting and LPO financing. <a href={LOAN_CONTACT_URL} rel="noopener" className="font-medium text-primary underline-offset-4 hover:underline">Ask a loan officer</a>.
        </p>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section className="border-y bg-secondary/30 py-16 md:py-24">
        <div className="container">
          <SectionHeader eyebrow="How it works" title="From form to funds in three steps" />
          <ol className="relative mx-auto mt-10 max-w-4xl space-y-4 md:mt-14 md:grid md:grid-cols-3 md:gap-6 md:space-y-0">
            {journey.map(({ icon: Icon, title, text }, i) => (
              <li key={title} style={{ animationDelay: `${i * 100}ms` }} className="relative flex gap-4 rounded-3xl border bg-card p-5 shadow-card animate-fade-in-up md:flex-col md:p-6">
                <div className="relative shrink-0">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-primary text-primary-foreground"><Icon className="h-5 w-5" aria-hidden /></span>
                  <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-card text-xs font-bold text-primary ring-2 ring-primary/20">{i + 1}</span>
                </div>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 text-center">
            <ApplyLink href={LOANS_URL}>Start my application <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></ApplyLink>
          </div>
        </div>
      </section>

      {/* ── Eligibility + visit us ───────────────────────────── */}
      <section className="container py-16 md:py-24">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border bg-card p-6 shadow-card md:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Eligibility</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">Who can apply?</h2>
            <ul className="mt-6 space-y-3">
              {eligibility.map((e) => (
                <li key={e} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/15"><CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden /></span>
                  <span className="text-sm">{e}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Documents:</span> they depend on the loan and the amount. Your loan officer confirms the list after you apply.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-3xl gradient-wallet p-6 text-white shadow-elegant md:p-8">
            <Building2 className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 opacity-10" aria-hidden />
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Prefer to talk in person?</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">Visit our office</h2>
            <p className="mt-3 text-white/80">Meet a loan officer, ask questions and apply face to face.</p>
            <div className="mt-6 space-y-3 text-sm">
              <a href={SITE.mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 hover:underline">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {SITE.address.full}
              </a>
              <p className="flex items-start gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {SITE.hours.weekdays}</p>
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ApplyLink href={`tel:${SITE.phone.e164}`} variant="light">Call {SITE.phone.display}</ApplyLink>
              <ApplyLink href={SITE.whatsappUrl} variant="ghost"><MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp</ApplyLink>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section className="container pb-16 md:pb-24">
        <SectionHeader eyebrow="Questions" title="Loan FAQs" />
        <div className="mx-auto mt-10 max-w-3xl">
          <FaqList faqs={faqs} />
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────── */}
      <section className="container">
        <div className="relative overflow-hidden rounded-[2rem] gradient-hero px-6 py-12 text-center text-white md:px-16 md:py-16">
          <div className="pointer-events-none absolute inset-0 hero-dots opacity-20" aria-hidden />
          <h2 className="relative text-3xl font-bold tracking-tight md:text-4xl">Ready when you are.</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/85">
            Choose your loan on gapcastle.com and apply in about five minutes. Funds go out within 24 hours of approval.
          </p>
          <div className="relative mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <ApplyLink href={LOANS_URL} variant="light">Apply on gapcastle.com <ArrowUpRight className="h-4 w-4" aria-hidden /></ApplyLink>
          </div>
          <p className="relative mx-auto mt-6 max-w-2xl text-[11px] leading-relaxed text-white/65">
            {SITE.legalName} is a registered money lender, incorporated in Nigeria in {SITE.foundingYear}. All loans are subject to approval. Rates,
            repayment terms and required documents depend on the product and amount, and your loan officer confirms them before you accept.
          </p>
        </div>
      </section>
    </>
  );
}
