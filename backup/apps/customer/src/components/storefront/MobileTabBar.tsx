"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  MapPin,
  PackageCheck,
  UserCircle2,
  UtensilsCrossed,
} from "lucide-react";

export function MobileTabBar() {
  const pathname = usePathname();
  const normalized = pathname.replace(/\/+$/, "") || "/";

  const tabs = [
    {
      href: "/",
      label: "Menu",
      icon: UtensilsCrossed,
      active: normalized === "/",
    },
    {
      href: "/subscriptions",
      label: "Plans",
      icon: CalendarCheck2,
      active: normalized === "/subscriptions",
    },
    {
      href: "/orders",
      label: "Orders",
      icon: PackageCheck,
      active: normalized === "/orders",
    },
    {
      href: "/addresses",
      label: "Addresses",
      icon: MapPin,
      active: normalized === "/addresses",
    },
    {
      href: "/account",
      label: "Account",
      icon: UserCircle2,
      active:
        normalized === "/account" ||
        normalized === "/login" ||
        normalized === "/signup",
    },
  ] as const;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="glass-bar pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1.5 pt-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1 text-[10px] font-semibold transition-colors active:scale-95 ${
                tab.active
                  ? "text-[var(--accent-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                  tab.active
                    ? "bg-[var(--accent-primary)] text-[var(--accent-ink)] lime-glow"
                    : ""
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
