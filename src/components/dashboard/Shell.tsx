"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  Activity as ActivityIcon,
  BarChart3,
  CalendarDays,
  CalendarRange,
  Clock3,
  Gift,
  LayoutGrid,
  Menu,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { useLifelog } from "@/store/lifelog";

const NAV = [
  { group: "Overview", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutGrid }] },
  {
    group: "Tracking",
    items: [
      { href: "/dashboard/tracker", label: "24-Hour Tracker", icon: Clock3 },
      { href: "/dashboard/activities", label: "Activity History", icon: ActivityIcon },
    ],
  },
  {
    group: "Goals",
    items: [
      { href: "/dashboard/goals", label: "My Goals", icon: Target },
      { href: "/dashboard/goals/analytics", label: "Goal Analytics", icon: TrendingUp },
    ],
  },
  {
    group: "Reports",
    items: [
      { href: "/dashboard/reports/daily", label: "Daily Report", icon: BarChart3 },
      { href: "/dashboard/reports/weekly", label: "Weekly Report", icon: CalendarRange },
      { href: "/dashboard/reports/monthly", label: "Monthly Report", icon: CalendarDays },
      { href: "/dashboard/reports/yearly", label: "Yearly Report", icon: Sparkles },
    ],
  },
  {
    group: "Personal",
    items: [
      { href: "/dashboard/wrapped", label: "LIFELOG Wrapped", icon: Gift },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function Shell({ children }: { children: ReactNode }) {
  const profile = useLifelog((s) => s.profile);
  const pathname = usePathname();
  // the mobile menu closes itself on navigation: it is open only for the path it was opened on
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null);

  if (!profile) return <Loading />;

  const activeHref = NAV.flatMap((g) => g.items.map((i) => i.href))
    .filter((h) => pathname === h || pathname.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string) => href === activeHref;

  const nav = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center justify-between px-2 pb-8">
        <Logo href="/dashboard" />
        <button className="rounded-full p-2 text-muted lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto scroll-thin">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="eyebrow mb-2 px-3 !text-[10px] !text-faint">{g.group}</div>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it.href);
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className={clsx(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] outline-offset-[-2px] transition-colors",
                        active ? "bg-white/[0.06] text-paper" : "text-muted hover:bg-white/[0.03] hover:text-paper"
                      )}
                    >
                      {active && <span className="absolute -left-4 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-ember" />}
                      <it.icon size={16} strokeWidth={1.7} className={active ? "text-ember" : ""} />
                      {it.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <Link href="/dashboard/settings" className="mt-6 flex items-center gap-3 rounded-2xl border border-line p-3 hover:border-line-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-ember to-[#9887ef] font-medium text-ink">
          {profile.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm">{profile.name}</span>
          <span className="block truncate text-xs text-faint">Private workspace</span>
        </span>
      </Link>
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line px-4 py-6 lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-ink px-4 py-6">{nav}</aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ink/80 px-5 py-3 backdrop-blur lg:hidden">
          <Logo href="/dashboard" />
          <button className="rounded-full border border-line-2 p-2" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={16} />
          </button>
        </div>
        <main className="mx-auto w-full max-w-[1240px] px-5 py-10 md:px-12 md:py-14">{children}</main>
      </div>
    </div>
  );
}

export function Loading() {
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="flex items-center gap-3 text-muted">
        <span className="h-2 w-2 animate-ping rounded-full bg-ember" />
        <span className="eyebrow">Opening your log</span>
      </div>
    </div>
  );
}
