import Link from "next/link";
import { LifeBuoy, Plus, ShieldCheck } from "lucide-react";
import { formatNaira } from "@/lib/format";

interface FlowAsideProps {
  balance: number;
  step: 1 | 2;
}

const steps = [
  { title: "Fill in the details", text: "We check the number, meter or smartcard where we can." },
  { title: "Review and pay", text: "Every amount and fee is shown before you confirm." },
  { title: "Get your receipt", text: "Tokens and PINs appear on screen and in your history." },
];

/**
 * Side panel for the purchase forms on wide screens (xl+), so the form isn't
 * left floating beside an empty half-page. Static help and links only.
 */
export function FlowAside({ balance, step }: FlowAsideProps) {
  return (
    <aside className="sticky top-8 hidden w-72 shrink-0 space-y-4 xl:block">
      <div className="rounded-2xl gradient-wallet p-5 text-white shadow-elegant">
        <p className="text-[11px] uppercase tracking-wider opacity-70">Wallet balance</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{formatNaira(balance)}</p>
        <Link
          prefetch={false}
          href="/account/wallet"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold transition-colors hover:bg-white/20"
        >
          <Plus className="h-3.5 w-3.5" /> Fund wallet
        </Link>
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-card">
        <p className="text-sm font-semibold">How it works</p>
        <ol className="mt-4 space-y-4">
          {steps.map((item, index) => {
            const done = index < step - 1;
            const current = index === step - 1;
            return (
              <li key={item.title} className="flex gap-3">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    current ? "bg-primary text-primary-foreground" : done ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm ${current ? "font-semibold" : "font-medium text-muted-foreground"}`}>{item.title}</span>
                  <span className="block text-xs text-muted-foreground">{item.text}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-5 flex items-center gap-1.5 border-t pt-4 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-success" /> Wallet payments need your transaction PIN.
        </p>
      </div>

      <Link
        prefetch={false}
        href="/account/support"
        className="flex items-center gap-3 rounded-2xl border bg-card p-4 text-sm shadow-card transition-colors hover:border-primary/40"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary"><LifeBuoy className="h-4 w-4" /></span>
        <span className="min-w-0">
          <span className="block font-semibold">Need help?</span>
          <span className="block text-xs text-muted-foreground">Open a support ticket</span>
        </span>
      </Link>
    </aside>
  );
}
