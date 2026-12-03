"use client";

import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Logo } from "@/components/Logo";
import { SessionTimeout } from "@/components/SessionTimeout";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, Wallet, Grid3x3, Receipt, Gift, Settings,
  LogOut, Menu, LifeBuoy, Phone, Wifi, Lightbulb, Tv, Home,
  GraduationCap, ShieldCheck, Sparkles, ChevronRight, ChevronLeft, Send, Zap
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRewardsSummary, useServices } from "@/hooks/useGapcastle";
import { formatNaira } from "@/lib/format";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { EmailVerificationBanner } from "@/components/EmailVerificationBanner";

const mainNav = [
  { to: "/account", label: "Dashboard", icon: LayoutDashboard },
  { to: "/account/wallet", label: "Wallet", icon: Wallet },
  { to: "/account/wallet/transfer", label: "Transfer", icon: Send },
  { to: "/account/transactions", label: "Transactions", icon: Receipt },
  { to: "/account/rewards", label: "Rewards", icon: Gift },
];

/** The phone tab bar: two tabs, the raised Pay button, one tab, then "More". */
const tabBarNav = [
  { to: "/account", label: "Home", icon: Home },
  { to: "/account/wallet", label: "Wallet", icon: Wallet },
  { to: "/account/services", label: "Pay", icon: Zap, primary: true },
  { to: "/account/transactions", label: "History", icon: Receipt },
];
const tabBarItem = "pressable flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-medium";

/** Titles for the phone app bar; the longest matching prefix wins. */
const pageTitles: Record<string, string> = {
  "/account/wallet/transfer": "Transfer",
  "/account/wallet": "Wallet",
  "/account/transactions": "History",
  "/account/rewards": "Rewards",
  "/account/services/success": "Payment",
  "/account/services/failed": "Payment",
  "/account/services": "Pay Bills",
  "/account/support/new": "New Ticket",
  "/account/support": "Support",
  "/account/settings": "Settings",
  "/account/airtime": "Airtime",
  "/account/data": "Mobile Data",
  "/account/cable": "PayTV",
  "/account/electricity": "Electricity",
  "/account/internet": "Internet",
  "/account/education": "Education",
  "/account/insurance": "Insurance",
  "/account/water": "Water",
  "/account/gas": "Gas",
  "/account/collection": "Collections",
  "/account/kyc": "Identity Check",
  "/account/credit-check": "Credit Check",
  "/account/verify": "Verification",
  "/account/verify-email": "Verify Email",
};

/**
 * Task screens: a payment, a transfer, a ticket. Like a native app, these hide
 * the tab bar so the screen's own action bar (Continue, Pay, Send) sits at the
 * bottom and a stray tap can't abandon a half-finished payment.
 */
const taskScreens = [
  "/account/airtime", "/account/data", "/account/cable", "/account/electricity", "/account/internet",
  "/account/education", "/account/insurance", "/account/water", "/account/gas", "/account/collection",
  "/account/kyc", "/account/credit-check", "/account/verify", "/account/wallet/transfer",
];

function isTaskScreen(pathname: string): boolean {
  return taskScreens.some((path) => pathname === path || pathname.startsWith(`${path}/`))
    // Each service and payment result under /account/services, and each ticket, but not the lists.
    || pathname.startsWith("/account/services/")
    || pathname.startsWith("/account/support/");
}

function titleFor(pathname: string): string {
  const match = Object.keys(pageTitles)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0];
  return match ? pageTitles[match] : "My Account";
}

/** Shortcuts to individual services; each shows only while its backend `slug` is active. */
const serviceShortcuts = [
  { slug: "airtime", to: "/account/airtime", label: "Buy Airtime", icon: Phone, color: "from-blue-400 to-blue-600" },
  { slug: "data", to: "/account/data", label: "Mobile Data", icon: Wifi, color: "from-emerald-400 to-emerald-600" },
  { slug: "electricity", to: "/account/electricity", label: "Electricity", icon: Lightbulb, color: "from-amber-400 to-orange-500" },
  { slug: "cable", to: "/account/cable", label: "PayTV", icon: Tv, color: "from-purple-400 to-purple-600" },
  { slug: "internet", to: "/account/internet", label: "Internet", icon: Wifi, color: "from-blue-400 to-blue-600" },
  { slug: "education", to: "/account/education", label: "Educational", icon: GraduationCap, color: "from-pink-400 to-rose-500" },
  { slug: "insurance", to: "/account/insurance", label: "Insurance", icon: ShieldCheck, color: "from-indigo-400 to-indigo-600" },
];

const allServicesNav = { to: "/account/services", label: "All Services", icon: Grid3x3, color: "from-slate-400 to-slate-600" };

const generalNav = [
  { to: "/account/support", label: "Support Tickets", icon: LifeBuoy },
  { to: "/account/settings", label: "Account Settings", icon: Settings },
];

interface AccountShellProps {
  children: React.ReactNode;
  /** Seeded from the server session — auth is already guaranteed by the layout. */
  user?: { name?: string | null; email?: string | null };
}

export function AccountShell({ children, user }: AccountShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => { await signOut({ callbackUrl: "/" }); };

  // These have their own child entries in the menu, or the prefix would light
  // both up (Wallet and Transfer, say).
  const exactMatchNav = ["/account", "/account/wallet"];
  const isPathActive = (to: string) => pathname === to || (!exactMatchNav.includes(to) && !!pathname?.startsWith(to));

  const userName = user?.name || "User";
  const userEmail = user?.email || "";
  const userInitial = userName.charAt(0).toUpperCase();
  const firstName = userName.split(" ")[0];
  const isHome = pathname === "/account";
  // Tab roots are where the tab bar leads; like native apps they have no back button.
  const isTabRoot = tabBarNav.some((item) => item.to === pathname);
  const showTabBar = !isTaskScreen(pathname ?? "");

  // The bonus is whatever an admin has set; hide the promo while it is paused.
  const { data: rewards } = useRewardsSummary();

  // Shortcuts stay hidden until the active list loads, so a deactivated
  // service never flashes into the menu.
  const { data: activeServices = [] } = useServices();
  const activeSlugs = new Set(activeServices.map((s: { slug: string }) => s.slug));
  const servicesNav = [...serviceShortcuts.filter((item) => activeSlugs.has(item.slug)), allServicesNav];
  const referralProgram = rewards?.program;
  const showReferralPromo = !referralProgram || (referralProgram.enabled && referralProgram.reward_amount > 0);

  const sheetLinks = [
    { to: "/account/wallet/transfer", label: "Transfer", icon: Send },
    { to: "/account/rewards", label: "Rewards", icon: Gift },
    ...generalNav,
  ];

  /** Back like a native app: history when there is some, else the parent page. */
  const goBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    const parent = pathname?.split("/").slice(0, -1).join("/") || "/account";
    router.push(parent.startsWith("/account") ? parent : "/account");
  };

  const SideNavItem = ({ item, onClick }: { item: any; onClick?: () => void }) => {
    const Icon = item.icon;
    const active = isPathActive(item.to);

    return (
      <Link prefetch={false}
        href={item.to}
        onClick={onClick}
        title={item.label}
        aria-label={item.label}
        className={cn(
          // Tablets (md) get an icon rail; the labels show from lg.
          "group relative flex items-center justify-center rounded-xl px-0 py-1 text-[13px] font-medium transition-all duration-300 overflow-hidden lg:justify-between lg:px-3",
          active
            ? "text-white"
            : "text-slate-300 hover:text-white"
        )}
      >
        {/* Active Background Glow */}
        {active && (
          <div className="absolute inset-0 bg-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] rounded-xl" />
        )}

        {/* Hover Background */}
        {!active && (
          <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.06] transition-colors rounded-xl" />
        )}

        <div className="relative flex items-center gap-3">
          <div className={cn(
            "flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-300 shadow-sm",
            active
              ? item.color
                ? cn("bg-gradient-to-br", item.color, "text-white shadow-md")
                : "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-indigo-500/25"
              : "bg-white/[0.08] text-slate-400 group-hover:bg-white/[0.12] group-hover:text-white"
          )}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          <span className="hidden truncate tracking-wide lg:inline">{item.label}</span>
        </div>

        {active && <ChevronRight className="relative hidden h-4 w-4 text-white/50 lg:block" />}
      </Link>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50/50">
      <SessionTimeout />

      {/* ═══════════ Desktop Sidebar ═══════════ */}
      <aside className="sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col md:flex lg:w-[280px] overflow-hidden bg-gradient-to-b from-[#0B0F19] to-[#111827]">

        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-[300px] bg-gradient-to-br from-indigo-600/20 to-purple-600/20 blur-3xl opacity-50 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-full h-[300px] bg-gradient-to-tl from-blue-600/10 to-transparent blur-3xl opacity-50 pointer-events-none" />

        <div className="relative z-10 h-16 flex shrink-0 items-center justify-center px-2 py-1.5 border-b border-white/[0.05] lg:justify-start lg:px-6">
          <Link prefetch={false} href="/account" className="brightness-300 contrast-150 iinvert filter">
            <Logo />
          </Link>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto py-4 px-3 custom-scrollbar lg:px-4">

          <div className="mb-5">
            <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500 lg:block">
              Overview
            </p>
            <nav className="space-y-0.5">
              {mainNav.map((item) => (
                <SideNavItem key={item.to} item={item} />
              ))}
            </nav>
          </div>

          <div className="mb-5">
            <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500 lg:block">
              Buy Services
            </p>
            <nav className="space-y-0.5">
              {servicesNav.map((item) => (
                <SideNavItem key={item.to} item={item} />
              ))}
            </nav>
          </div>

          <div>
            <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500 lg:block">
              Account
            </p>
            <nav className="space-y-0.5">
              {generalNav.map((item) => (
                <SideNavItem key={item.to} item={item} />
              ))}
            </nav>
          </div>
        </div>

        {/* Refer & Earn: one slim row, hidden on short screens so the menu above never scrolls. */}
        {showReferralPromo && (
          <div className="relative z-10 px-4 pb-3 max-lg:hidden [@media(max-height:940px)]:hidden">
            <Link prefetch={false}
              href="/account/rewards"
              className="group flex items-center gap-3 rounded-xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-3 transition-colors hover:from-white/15 hover:to-white/10"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 to-purple-500 text-white shadow-lg">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[13px] font-bold text-white">Refer &amp; Earn</span>
                <span className="block truncate text-[11px] text-slate-300">
                  {referralProgram ? `${formatNaira(referralProgram.reward_amount)} for each friend` : "A bonus for each friend"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}

        {/* User Profile Footer */}
        <div className="relative z-10 border-t border-white/[0.05] px-3 py-3 bg-black/20 backdrop-blur-sm lg:px-4">
          <div className="flex flex-col items-center gap-2 lg:flex-row lg:justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-sm font-bold shadow-[0_0_15px_rgba(99,102,241,0.5)] border border-white/10">
                {userInitial}
              </div>
              <div className="hidden truncate lg:block">
                <p className="truncate text-sm font-semibold text-white tracking-wide">{userName}</p>
                <p className="truncate text-[11px] text-slate-400">{userEmail}</p>
              </div>
            </div>
            <button
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white transition-all"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ═══════════ Mobile App Bar & Content ═══════════ */}
      {/* min-w-0, not overflow-hidden: that would stop the header sticking. */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="app-chrome sticky top-0 z-30 shrink-0 border-b border-slate-200/60 bg-white/90 pt-safe backdrop-blur-xl md:hidden">
          <div className="flex h-14 items-center gap-2 px-3">
            {isHome ? (
              <div className="flex min-w-0 flex-1 items-center gap-2.5 pl-1">
                <Link prefetch={false}
                  href="/account/settings"
                  aria-label="Account settings"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-xs font-bold text-white shadow-md"
                >
                  {userInitial}
                </Link>
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-medium text-slate-500">Welcome back</p>
                  <p className="truncate text-[15px] font-bold text-slate-900">Hi, {firstName}</p>
                </div>
              </div>
            ) : isTabRoot ? (
              <p className="min-w-0 flex-1 truncate pl-1.5 text-[19px] font-bold tracking-tight text-slate-900">{titleFor(pathname ?? "")}</p>
            ) : (
              <>
                <button type="button" onClick={goBack} aria-label="Go back" className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100">
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <p className="min-w-0 flex-1 truncate text-[17px] font-bold text-slate-900">{titleFor(pathname ?? "")}</p>
              </>
            )}
            <Link prefetch={false}
              href="/account/support"
              aria-label="Help and support"
              className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
            >
              <LifeBuoy className="h-5 w-5" />
            </Link>
          </div>
        </header>

        {/* Bottom padding keeps the last row clear of the tab bar on phones, or the home indicator on task screens. */}
        <main className={cn("flex-1 p-4 md:p-8 md:pb-8", showTabBar ? "pb-tabbar" : "pb-[calc(1rem+env(safe-area-inset-bottom))]")}>
          {/* One column for every page: pages align to its left edge rather than centring themselves. */}
          <div className="mx-auto max-w-6xl">
            <EmailVerificationBanner />
            {children}
          </div>
        </main>

        {/* ═══════════ Mobile "More" bottom sheet ═══════════ */}
        <Drawer open={mobileOpen} onOpenChange={setMobileOpen} shouldScaleBackground={false}>
          <DrawerContent className="app-chrome max-h-[88dvh] rounded-t-3xl border-0 bg-white md:hidden">
            <DrawerTitle className="sr-only">Menu</DrawerTitle>
            <DrawerDescription className="sr-only">Services, account and sign out</DrawerDescription>
            <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-sm font-bold text-white">
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{userName}</p>
                  <p className="truncate text-xs text-slate-500">{userEmail}</p>
                </div>
              </div>

              <p className="mb-3 mt-6 px-1 text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">Pay bills</p>
              <div className="grid grid-cols-4 gap-x-2 gap-y-4">
                {servicesNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link prefetch={false} key={item.to} href={item.to} onClick={() => setMobileOpen(false)} className="pressable flex flex-col items-center gap-1.5 text-center">
                      <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md", item.color)}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="line-clamp-2 text-[11px] font-medium leading-tight text-slate-700">{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <p className="mb-2 mt-7 px-1 text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">Account</p>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
                {sheetLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isPathActive(item.to);
                  return (
                    <Link prefetch={false} key={item.to} href={item.to} onClick={() => setMobileOpen(false)} className={cn("flex items-center gap-3 px-4 py-3.5 text-[15px] font-medium transition-colors", active ? "bg-indigo-50 text-indigo-700" : "text-slate-700 active:bg-slate-50")}>
                      <Icon className={cn("h-5 w-5", active ? "text-indigo-600" : "text-slate-400")} />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight className="h-4 w-4 text-slate-300" />
                    </Link>
                  );
                })}
              </div>

              {showReferralPromo && (
                <Link prefetch={false} href="/account/rewards" onClick={() => setMobileOpen(false)} className="pressable mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 p-4 text-white">
                  <Sparkles className="h-5 w-5 shrink-0" />
                  <span className="flex-1 text-sm font-semibold">
                    {referralProgram ? `Refer a friend, earn ${formatNaira(referralProgram.reward_amount)}` : "Refer a friend and earn a bonus"}
                  </span>
                  <ChevronRight className="h-4 w-4 opacity-70" />
                </Link>
              )}

              <Button variant="outline" className="mt-5 h-12 w-full rounded-2xl border-red-200 bg-red-50 font-bold text-red-600 hover:bg-red-100 hover:text-red-700" onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </Button>
            </div>
          </DrawerContent>
        </Drawer>

        <InstallPrompt className={showTabBar ? "bottom-above-tabbar md:bottom-6" : "max-md:hidden md:bottom-6"} />

        {/* ═══════════ Mobile Tab Bar ═══════════ */}
        <nav
          aria-label="Main"
          hidden={!showTabBar}
          className="app-chrome fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 bg-white/95 pb-safe shadow-[0_-4px_16px_-8px_rgba(15,23,42,0.12)] backdrop-blur-xl md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 items-end">
            {tabBarNav.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(item.to);

              if (item.primary) {
                return (
                  <Link prefetch={false} key={item.to} href={item.to} aria-current={active ? "page" : undefined} className="pressable flex flex-col items-center gap-1 pb-1.5 text-[11px] font-semibold text-primary">
                    <span className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary text-white shadow-elegant ring-4 ring-white">
                      <Icon className="h-6 w-6" />
                    </span>
                    {item.label}
                  </Link>
                );
              }

              return (
                <Link prefetch={false} key={item.to} href={item.to} aria-current={active ? "page" : undefined} className={cn(tabBarItem, active ? "text-primary" : "text-slate-500")}>
                  <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-primary/10")}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {item.label}
                </Link>
              );
            })}
            <button type="button" onClick={() => setMobileOpen(true)} aria-haspopup="dialog" className={cn(tabBarItem, mobileOpen ? "text-primary" : "text-slate-500")}>
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", mobileOpen && "bg-primary/10")}><Menu className="h-5 w-5" /></span>
              More
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
