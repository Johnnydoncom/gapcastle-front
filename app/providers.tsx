"use client";

import { isServer, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

let browserQueryClient: QueryClient | undefined;

/**
 * The server gets a fresh client for every render, so one request's cached
 * data (balances, transactions) can never appear in another request's HTML.
 * The browser keeps a single client for the whole visit, as before.
 */
function getQueryClient(): QueryClient {
  if (isServer) {
    return new QueryClient();
  }

  browserQueryClient ??= new QueryClient();

  return browserQueryClient;
}

/**
 * App-wide client providers. The NextAuth SessionProvider lives in the
 * account layout (AccountSessionProvider) so public pages never hit
 * /api/auth/session.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {children}
        <Toaster />
        <Sonner />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
