"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Chrome/Edge/Samsung Internet's install event (not in the TS DOM lib). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "gc-install-dismissed-at";
const DISMISS_DAYS = 14;

/*
 * The browser fires `beforeinstallprompt` once, often before React hydrates,
 * so it is caught at module load and kept here for every component to share.
 */
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** For values read once from the browser that never change while the page is open. */
const subscribeNever = () => () => {};

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone/iPad Safari, the one browser with no install event. */
function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIos && !/crios|fxios|edgios/i.test(ua);
}

type InstallMode = "prompt" | "ios" | null;

/** What install route this browser offers, or null when already installed or unsupported. */
export function useInstallMode(): { mode: InstallMode; install: () => Promise<void> } {
  const promptReady = useSyncExternalStore(subscribe, () => deferredPrompt !== null, () => false);
  // Server snapshots assume "installed" so nothing renders until the browser says otherwise.
  const standalone = useSyncExternalStore(subscribeNever, isStandalone, () => true);
  const ios = useSyncExternalStore(subscribeNever, isIosSafari, () => false);

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice.catch(() => undefined);
    deferredPrompt = null;
    notify();
  };

  const mode: InstallMode = standalone ? null : promptReady ? "prompt" : ios ? "ios" : null;
  return { mode, install };
}

function readDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

/**
 * A small card inviting phone users to add Gap Castle to their home screen.
 * It waits a few seconds, stays hidden once installed, and a dismissal is
 * remembered for two weeks.
 */
export function InstallPrompt({ className }: { className?: string }) {
  const { mode, install } = useInstallMode();
  const dismissedEarlier = useSyncExternalStore(subscribeNever, readDismissed, () => true);
  const [delayPassed, setDelayPassed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!mode) return;
    const timer = window.setTimeout(() => setDelayPassed(true), 4000);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const visible = !!mode && delayPassed && !dismissed && !dismissedEarlier;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Private mode: the card simply comes back next visit.
    }
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Install the Gap Castle app"
      className={cn(
        "fixed inset-x-3 z-40 mx-auto max-w-md animate-fade-in-up rounded-2xl border bg-card/95 p-4 shadow-elegant backdrop-blur-xl md:inset-x-auto md:right-6 md:w-96",
        className,
      )}
    >
      <button type="button" onClick={dismiss} aria-label="Not now" className="absolute right-2.5 top-2.5 rounded-full p-1.5 text-muted-foreground hover:bg-secondary">
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3 pr-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl border bg-white" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">Get the Gap Castle app</p>
          {mode === "prompt" ? (
            <p className="mt-0.5 text-xs text-muted-foreground">Add it to your home screen to pay bills faster, full screen. It takes no storage space.</p>
          ) : (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Tap <Share className="mx-0.5 inline h-3.5 w-3.5 -translate-y-px text-primary" aria-label="Share" /> in Safari, then{" "}
              <span className="whitespace-nowrap font-medium text-foreground">
                <SquarePlus className="mx-0.5 inline h-3.5 w-3.5 -translate-y-px text-primary" aria-hidden />Add to Home Screen
              </span>.
            </p>
          )}
        </div>
      </div>
      {mode === "prompt" && (
        <div className="mt-3 flex gap-2">
          <Button variant="ghost" size="sm" className="flex-1 rounded-xl" onClick={dismiss}>Not now</Button>
          <Button size="sm" className="flex-1 gap-1.5 rounded-xl" onClick={() => { install().finally(dismiss); }}>
            <Download className="h-4 w-4" /> Install
          </Button>
        </div>
      )}
    </div>
  );
}
