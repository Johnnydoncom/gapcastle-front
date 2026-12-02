import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { ReloadButton } from "@/components/pwa/ReloadButton";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false, follow: false },
};

/**
 * Served by the service worker when a page can't be reached. Static and
 * self-contained, because it is precached and shown with no network.
 */
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-accent text-primary">
        <WifiOff className="h-9 w-9" aria-hidden />
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight">You&apos;re offline</h1>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        Check your mobile data or Wi-Fi and try again. No payment is made while you&apos;re offline.
      </p>
      <ReloadButton />
    </main>
  );
}
