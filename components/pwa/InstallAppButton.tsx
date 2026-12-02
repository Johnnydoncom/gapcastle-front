"use client";

import { Download, Share, SquarePlus, Smartphone } from "lucide-react";
import { useInstallMode } from "@/components/pwa/InstallPrompt";

/**
 * "Install the app" call to action for marketing pages. Shows the browser's
 * one-tap install where offered, Safari's Add to Home Screen steps on iPhone,
 * and generic guidance everywhere else.
 */
export function InstallAppButton() {
  const { mode, install } = useInstallMode();

  if (mode === "prompt") {
    return (
      <button type="button" onClick={install} className="pressable inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-sm font-semibold text-primary shadow-elegant hover:bg-white/90">
        <Download className="h-4 w-4" aria-hidden /> Install Gap Castle
      </button>
    );
  }

  if (mode === "ios") {
    return (
      <p className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-2xl bg-white/10 px-4 py-3 text-sm ring-1 ring-white/20">
        Tap <Share className="h-4 w-4" aria-label="Share" /> in Safari, then
        <span className="inline-flex items-center gap-1 font-semibold"><SquarePlus className="h-4 w-4" aria-hidden /> Add to Home Screen</span>
      </p>
    );
  }

  return (
    <p className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm ring-1 ring-white/20">
      <Smartphone className="h-4 w-4 shrink-0" aria-hidden />
      Open this page in your phone&apos;s browser and choose &ldquo;Install app&rdquo; or &ldquo;Add to Home Screen&rdquo;.
    </p>
  );
}
