import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/**
 * Installable app manifest. The installed app opens on /account: signed-in
 * users land on their dashboard and everyone else is sent to /login by the
 * proxy, the way a native banking app opens.
 *
 * Shortcuts point only at pages that exist whatever services an admin has
 * switched off, so a deactivated service never appears on a home screen.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE.name,
    short_name: SITE.name,
    description: "Pay bills, buy airtime and data, and fund your wallet in seconds.",
    start_url: "/account?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["finance", "utilities"],
    lang: "en-NG",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Pay a bill", short_name: "Pay", url: "/account/services", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My wallet", short_name: "Wallet", url: "/account/wallet", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Transaction history", short_name: "History", url: "/account/transactions", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
