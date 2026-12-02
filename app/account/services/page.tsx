"use client";
import Link from "next/link";
import { useServices } from "@/hooks/useGapcastle";
import { getServiceUi } from "@/lib/services";
import * as Icons from "lucide-react";
import { ChevronRight, CircleDollarSign } from "lucide-react";

export default function Services() {
  const { data: services, isLoading } = useServices();

  return (
    <div className="space-y-6">
      {/* On phones the app bar already says "Pay Bills". */}
      <div className="hidden md:block">
        <h1 className="text-2xl font-bold">Services</h1>
        <p className="text-sm text-muted-foreground">Pick a service to get started.</p>
      </div>

      {isLoading ? (
        <>
          <div className="space-y-2 sm:hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
          <div className="hidden grid-cols-2 gap-4 sm:grid sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl border bg-muted" />
            ))}
          </div>
        </>
      ) : !services?.length ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No active services at the moment. Please check back soon.
        </p>
      ) : (
        <>
          {/* Phones: one grouped list, like a native settings screen. */}
          <div className="overflow-hidden rounded-3xl border bg-card shadow-card sm:hidden">
            <ul className="divide-y divide-border/60">
              {services.map((s: { slug: string; name: string; description?: string }) => {
                const ui = getServiceUi(s.slug);
                const Icon = ((Icons as any)[ui.icon] ?? CircleDollarSign) as React.ElementType;
                return (
                  <li key={s.slug}>
                    <Link prefetch={false} href={`/account/${ui.href}`} className="flex items-center gap-3.5 px-4 py-3.5 transition-colors active:bg-muted/60">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${ui.color}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{s.name || ui.label}</span>
                        <span className="line-clamp-1 text-xs text-muted-foreground">{s.description || ui.description}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="hidden grid-cols-2 gap-4 sm:grid sm:grid-cols-3 lg:grid-cols-4">
            {services.map((s: { slug: string; name: string; description?: string }) => {
              const ui = getServiceUi(s.slug);
              const Icon = ((Icons as any)[ui.icon] ?? CircleDollarSign) as React.ElementType;
              return (
                <Link prefetch={false}
                  key={s.slug}
                  href={`/account/${ui.href}`}
                  className="group rounded-2xl border bg-card p-5 shadow-card transition hover:-translate-y-1 hover:shadow-elegant"
                >
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${ui.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-semibold">{s.name || ui.label}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {s.description || ui.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
