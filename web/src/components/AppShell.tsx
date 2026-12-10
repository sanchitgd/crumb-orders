"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Logo } from "./Logo";
import { Skeleton, cx } from "./ui";

const NAV = [
  { href: "/", label: "Dashboard", icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/orders", label: "Orders", icon: "M6 3h12l1 4H5l1-4Zm-1 4h14v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7Zm4 5h6" },
  { href: "/products", label: "Products", icon: "M4 7l8-4 8 4-8 4-8-4Zm0 0v10l8 4 8-4V7M12 11v10" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, session, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (ready && !session) router.replace("/login");
  }, [ready, session, router]);

  if (!ready || !session) return <ShellSkeleton />;

  const initials = session.user.name.split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <div className="flex min-h-screen bg-stone-50">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-stone-200 bg-white px-4 py-5 md:flex">
        <Logo className="px-2" />
        <nav className="mt-8 space-y-1">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active ? "bg-amber-50 text-amber-800" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                )}
              >
                <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                  <path d={item.icon} />
                </svg>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-500">
          Demo project with made-up data. Built with Next.js and Spring Boot.
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-stone-200 bg-white/85 px-6 backdrop-blur">
          <Logo className="md:hidden" />
          <div className="hidden text-sm text-stone-500 md:block">Crumb &amp; Co. Bakery</div>
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium text-stone-900">{session.user.name}</div>
              <div className="text-xs text-stone-500">{session.user.roles.includes("ADMIN") ? "Owner" : "Staff"}</div>
            </div>
            <div className="grid size-9 place-items-center rounded-full bg-amber-100 text-sm font-semibold text-amber-800">{initials}</div>
            <button onClick={signOut} className="rounded-lg px-2.5 py-1.5 text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-800">
              Sign out
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-stone-50">
      <div className="hidden w-60 border-r border-stone-200 bg-white md:block" />
      <div className="flex-1 p-8">
        <Skeleton className="h-8 w-48" />
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    </div>
  );
}
