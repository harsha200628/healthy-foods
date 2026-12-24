"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  MapPin,
  Moon,
  PackageCheck,
  ShoppingBag,
  Sun,
  Truck,
  UserCircle2,
} from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { SocialIconButtons } from "@/components/storefront/SocialLinks";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

interface NavbarProps {
  totalItems?: number;
  onOpenBag?: () => void;
  brandName?: string;
}

const NAV_LINKS = [
  { href: "/#menu", match: "/", label: "Menu" },
  { href: "/subscriptions", match: "/subscriptions", label: "Plans", icon: CalendarCheck2 },
  { href: "/orders", match: "/orders", label: "Orders", icon: PackageCheck },
  { href: "/addresses", match: "/addresses", label: "Addresses", icon: MapPin },
  { href: "/account", match: "/account", label: "Account", icon: UserCircle2 },
] as const;

export function Navbar({
  totalItems = 0,
  onOpenBag,
  brandName = "House Of Bowls",
}: NavbarProps) {
  const pathname = usePathname();
  const normalized = pathname.replace(/\/+$/, "") || "/";
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40">
      {/* Slim futuristic announcement ticker bar */}
      <div className="bg-[var(--bg-ticker)] text-[var(--bg-ticker-ink)]">
        <Container className="flex h-8 items-center justify-between gap-2 text-[11px] font-semibold">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
            <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Morning 7–11 AM · Evening 5–11 PM</span>
          </span>
          <Link
            href="/subscriptions"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors hover:bg-black/25"
          >
            <span>Meal Plans · From ₹469</span>
          </Link>
        </Container>
      </div>

      {/* Main frosted glass navbar */}
      <div className="glass-bar border-b border-[var(--border-subtle)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--accent-ink)]"
        >
          Skip to main content
        </a>

        <Container className="flex h-15 items-center justify-between gap-2 md:h-[70px] md:gap-4">
          <Link
            href="/"
            className="group inline-flex min-w-0 items-center gap-2.5 text-[var(--text-primary)]"
          >
            <span className="lime-glow flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-primary)] text-[10px] font-extrabold tracking-tight text-[var(--accent-ink)] transition-transform duration-200 group-hover:scale-105 md:h-10 md:w-10 md:text-[11px]">
              HOB
            </span>
            <span className="whitespace-nowrap font-display text-base font-extrabold leading-none tracking-tight md:text-lg">
              {brandName}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] p-1 md:flex"
          >
            {NAV_LINKS.map((link) => {
              const active =
                link.match === "/"
                  ? normalized === "/"
                  : link.match === "/account"
                    ? normalized === "/account" ||
                      normalized === "/login" ||
                      normalized === "/signup"
                    : normalized === link.match;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all lg:text-sm ${
                    active
                      ? "bg-[var(--accent-primary)] font-bold text-[var(--accent-ink)] lime-glow"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <SocialIconButtons className="hidden sm:flex" />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] active:scale-95 md:h-10 md:w-10"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              )}
            </button>

            {onOpenBag && (
              <Button
                variant={totalItems > 0 ? "primary" : "outline"}
                size="sm"
                onClick={onOpenBag}
                className="min-h-9 whitespace-nowrap px-3 md:min-h-10 md:px-4"
                aria-label={`Open order bag, ${totalItems} items`}
              >
                <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Order Bag</span>
                <span className="inline sm:hidden">Bag</span>
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-extrabold ${
                    totalItems > 0
                      ? "bg-black/20 text-[var(--accent-ink)]"
                      : "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  }`}
                >
                  {totalItems}
                </span>
              </Button>
            )}
          </div>
        </Container>
      </div>
    </header>
  );
}
