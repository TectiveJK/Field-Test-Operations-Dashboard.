"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  ClipboardList,
  Cpu,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  Network,
  RotateCcw,
  Satellite,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { useSso } from "@/components/sso-gate";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/sso";
import { LogIssueDialog } from "@/components/log-issue-dialog";
import { OfflineBanner } from "@/components/offline-banner";
import { WeatherWidget } from "@/components/weather-widget";
import { forceAppUpdate, PwaRegister } from "@/components/pwa-register";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useNow } from "@/lib/clock";
import { formatClock } from "@/lib/format";
import { openIssues } from "@/lib/selectors";
import { useHub } from "@/lib/store";
import { cn } from "@/lib/utils";
import { APP_VERSION } from "@/lib/version";

const nav = [
  { href: "/", label: "Today", icon: LayoutGrid },
  { href: "/plan", label: "Plan", icon: ClipboardList },
  { href: "/tests", label: "Tests", icon: Activity },
  { href: "/fleet", label: "Fleet", icon: Cpu },
  { href: "/issues", label: "Issues", icon: AlertTriangle },
  { href: "/deploy", label: "Deploy", icon: ClipboardCheck },
  { href: "/gnss-denied-logs", label: "GNSS denied logs", icon: Satellite },
  { href: "/networking", label: "Networking", icon: Network },
  { href: "/reports", label: "Reports", icon: FileText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShellView query="">{children}</AppShellView>}>
      <AppShellWithSearch>{children}</AppShellWithSearch>
    </Suspense>
  );
}

function AppShellWithSearch({ children }: { children: React.ReactNode }) {
  const search = useSearchParams();
  const query = search.toString();
  return <AppShellView query={query ? `?${query}` : ""}>{children}</AppShellView>;
}

function AppShellView({
  children,
  query,
}: {
  children: React.ReactNode;
  query: string;
}) {
  const pathname = usePathname();
  const hrefOf = (path: string) => `${path}${query}`;
  const { state, reset } = useHub();
  const { session, signOut } = useSso();
  const now = useNow();
  const [menuOpen, setMenuOpen] = useState(false);
  const open = openIssues(state).length;

  return (
    <div className="flex min-h-full bg-[var(--ops-canvas)]">
      <PwaRegister />
      <aside className="hidden w-[15.5rem] shrink-0 flex-col border-r border-white/10 bg-[var(--ops-navy)] text-white md:flex">
        <div className="border-b border-white/10 px-4 py-5">
          <div className="flex items-start gap-3">
            <BrandMark />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[var(--ops-orange)]">TECTIVE</p>
              <h1 className="mt-1 text-base font-semibold leading-tight text-white">
                Field Test Operations
              </h1>
            </div>
          </div>
          <p className="mt-2 text-xs text-white/70">Daily hub · SkyCommand / PX4 / ReFly</p>
          <p className="mt-1 font-mono text-[11px] text-white/50">v{APP_VERSION}</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {nav.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={hrefOf(item.href)}
                className={cn(
                  "flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white",
                  active &&
                    "bg-[var(--ops-orange)] text-[var(--ops-navy)] shadow-sm hover:bg-[var(--ops-orange)] hover:text-[var(--ops-navy)]"
                )}
              >
                <Icon className="size-4" />
                {item.label}
                {item.href === "/issues" && open > 0 ? (
                  <span
                    className={cn(
                      "ml-auto rounded-full px-1.5 text-[11px] font-semibold",
                      active ? "bg-[var(--ops-navy)]/15 text-[var(--ops-navy)]" : "bg-[var(--ops-orange)]/20 text-[var(--ops-orange)]"
                    )}
                  >
                    {open}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <p className="mb-2 truncate font-mono text-[11px] text-white/50" title={session.email}>
            {session.email}
          </p>
          <Button
            variant="outline"
            className="w-full justify-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => {
              reset();
              void forceAppUpdate();
            }}
          >
            <RotateCcw data-icon="inline-start" />
            Reset to source apps
          </Button>
          <Button
            variant="outline"
            className="mt-2 w-full justify-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={signOut}
          >
            <LogOut data-icon="inline-start" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
        <OfflineBanner />
        {session.source === "local-preview" ? (
          <p className="border-b border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 sm:px-5">
            Local preview on this computer — not company SSO. Live Pages requires @{ALLOWED_EMAIL_DOMAIN}.
          </p>
        ) : null}
        <header className="sticky top-0 z-20 border-b border-[var(--ops-navy)]/15 bg-white/95 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-3 py-3 sm:px-5">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button variant="outline" size="icon" className="bg-white md:hidden" />
                }
              >
                <Menu />
                <span className="sr-only">Open menu</span>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-72 border-white/10 bg-[var(--ops-navy)] text-white [&_[data-slot=sheet-close]]:text-white"
              >
                <SheetHeader>
                  <div className="flex items-center gap-3">
                    <BrandMark className="size-9" />
                    <div className="min-w-0">
                      <SheetTitle className="text-[var(--ops-orange)]">TECTIVE</SheetTitle>
                      <SheetDescription className="text-white/70">Field Test Operations</SheetDescription>
                    </div>
                  </div>
                </SheetHeader>
                <nav className="flex flex-col gap-1 px-3">
                  {nav.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={hrefOf(item.href)}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white",
                          active &&
                            "bg-[var(--ops-orange)] text-[var(--ops-navy)] hover:bg-[var(--ops-orange)] hover:text-[var(--ops-navy)]"
                        )}
                      >
                        <Icon className="size-4" />
                        {item.label}
                        {item.href === "/issues" && open > 0 ? (
                          <span
                            className={cn(
                              "ml-auto rounded-full px-1.5 text-[11px] font-semibold",
                              active
                                ? "bg-[var(--ops-navy)]/15 text-[var(--ops-navy)]"
                                : "bg-[var(--ops-orange)]/20 text-[var(--ops-orange)]"
                            )}
                          >
                            {open}
                          </span>
                        ) : null}
                      </Link>
                    );
                  })}
                </nav>
                <div className="px-3 pt-3">
                  <p className="mb-1 truncate font-mono text-[11px] text-white/50" title={session.email}>
                    {session.email}
                  </p>
                  <p className="mb-2 font-mono text-[11px] text-white/50">v{APP_VERSION}</p>
                  <Button
                    variant="outline"
                    className="w-full justify-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    onClick={() => {
                      setMenuOpen(false);
                      reset();
                      void forceAppUpdate();
                    }}
                  >
                    <RotateCcw data-icon="inline-start" />
                    Reset to source apps
                  </Button>
                  <Button
                    variant="outline"
                    className="mt-2 w-full justify-start border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    onClick={() => {
                      setMenuOpen(false);
                      signOut();
                    }}
                  >
                    <LogOut data-icon="inline-start" />
                    Sign out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-[var(--ops-navy)]">{state.site}</p>
                <StatusBadge value={state.decision} />
              </div>
              <p className="truncate text-xs text-[var(--ops-navy)]/70">
                {[state.operator, state.builds.at(-1)?.label, state.weather].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="order-last w-full border-t border-[var(--ops-navy)]/15 pt-2 text-right sm:order-none sm:w-auto sm:border-0 sm:pt-0">
              <p className="font-mono text-[11px] font-medium text-[var(--ops-navy)] sm:text-sm">
                {now ? formatClock(now) : "—"}
              </p>
              <WeatherWidget />
              <p className="font-mono text-[11px] text-[var(--ops-navy)]/55">v{APP_VERSION}</p>
            </div>
            <LogIssueDialog />
          </div>
        </header>

        <main className="flex-1 px-3 py-4 sm:px-5">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-white/10 bg-[var(--ops-navy)] md:hidden">
          {nav.slice(0, 5).map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={hrefOf(item.href)}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-white/70",
                  active && "text-[var(--ops-orange)]"
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
