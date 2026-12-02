"use client";

import { ArrowLeft } from "lucide-react";
import { formatNaira } from "@/lib/format";

interface FlowHeaderProps {
  title: string;
  step: 1 | 2;
  balance: number;
  onBack: () => void;
}

const stepLabels = { 1: "Fill details", 2: "Review" } as const;

/**
 * Header for the two-step purchase forms (bill payments, KYC).
 *
 * From md up it shows its own back button and title. On phones the account
 * app bar already has both, so this shrinks to a step progress strip and the
 * wallet balance; a second back button there used to leave the page while the
 * app bar's went to the previous screen.
 */
export function FlowHeader({ title, step, balance, onBack }: FlowHeaderProps) {
  const balanceChip = (
    <div className="flex flex-col items-end justify-center rounded-xl bg-primary/5 px-3 py-1.5 text-right ring-1 ring-primary/10">
      <span className="text-[9px] font-bold uppercase tracking-widest text-primary/70">Balance</span>
      <span className="text-sm font-black tracking-tight text-primary md:text-base">{formatNaira(balance)}</span>
    </div>
  );

  return (
    <>
      {/* Phones */}
      <div className="mb-5 flex items-center gap-4 border-b bg-muted/20 px-4 py-3 md:hidden">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">
            <span className="font-bold text-primary">Step {step} of 2</span> · {stepLabels[step]}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1.5" aria-hidden>
            <span className="h-1.5 rounded-full bg-primary" />
            <span className={`h-1.5 rounded-full transition-colors duration-300 ${step === 2 ? "bg-primary" : "bg-primary/15"}`} />
          </div>
        </div>
        {balanceChip}
      </div>

      {/* Tablets and desktop */}
      <div className="mb-6 hidden items-center justify-between border-b bg-muted/20 px-8 py-5 md:flex">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            aria-label={step === 2 ? "Back to details" : "Back to services"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background text-foreground shadow-sm ring-1 ring-border transition hover:bg-muted"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold leading-none tracking-tight">{title}</h1>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <span className={step === 1 ? "font-bold text-primary" : ""}>Step {step}</span>
              <span>&middot;</span>
              <span>{stepLabels[step]}</span>
            </div>
          </div>
        </div>
        {/* xl shows the balance in the side panel instead. */}
        <div className="xl:hidden">{balanceChip}</div>
      </div>
    </>
  );
}
