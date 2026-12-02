"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, Zap, Landmark, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Phone tab bar for the public site, so it handles like the app. "Pay" and
 * "Account" go into /account with prefetch off (each prefetch there costs a
 * proxy run); visitors who aren't signed in are sent to /login.
 */
const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/features", label: "Features", icon: Sparkles },
  { href: "/account/services", label: "Pay", icon: Zap, primary: true },
  { href: "/loans", label: "Loans", icon: Landmark },
  { href: "/account", label: "Account", icon: UserRound },
] as const;

export function MarketingTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Quick navigation"
      className="app-chrome fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-card/95 pb-safe shadow-[0_-6px_24px_-12px_hsl(230_47%_11%/0.18)] backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-end">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isAccountLink = tab.href.startsWith("/account");
          const active = !isAccountLink && (tab.href === "/" ? pathname === "/" : pathname?.startsWith(tab.href));

          if ("primary" in tab) {
            return (
              <Link key={tab.href} href={tab.href} prefetch={false} className="pressable flex flex-col items-center gap-1 pb-2 text-[11px] font-semibold text-primary">
                <span className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary text-primary-foreground shadow-elegant ring-4 ring-card">
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                {tab.label}
              </Link>
            );
          }

          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={isAccountLink ? false : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "pressable flex flex-col items-center gap-0.5 pb-2 pt-2.5 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-primary/10")}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
