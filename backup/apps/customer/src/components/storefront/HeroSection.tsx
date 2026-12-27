"use client";

import Link from "next/link";
import { ArrowRight, Sparkles, Zap } from "lucide-react";
import type { StoreSettings } from "@/types/domain";
import { Container } from "@/components/ui/Container";

export function HeroSection({ settings }: { settings: StoreSettings }) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="hero-mesh relative overflow-hidden border-b border-[var(--border-subtle)] py-10 sm:py-14 lg:py-16"
    >
      <Container>
        <div className="mx-auto max-w-3xl space-y-5 text-center sm:space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                settings.isKitchenOpen
                  ? "border-[var(--border-strong)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  settings.isKitchenOpen
                    ? "animate-hob-pulse bg-[var(--accent-primary)]"
                    : "bg-[var(--danger)]"
                }`}
                aria-hidden="true"
              />
              {settings.isKitchenOpen ? "Kitchen Open" : "Kitchen Paused"}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
              <Sparkles
                className="h-3 w-3 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              Fresh • Macro-Built • Daily
            </span>
          </div>

          <h1
            id="hero-heading"
            className="font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl"
          >
            <span className="text-[var(--accent-primary)]">Fresh Bowls.</span>{" "}
            Bold Fuel.{" "}
            <span className="text-[var(--accent-primary)]">Every Morning.</span>
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Small-batch, protein-packed bowls crafted fresh daily by{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {settings.brandName}
            </strong>{" "}
            with choice of{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              Morning (7:00 AM – 11:00 AM)
            </strong>{" "}
            or{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              Evening (5:00 PM – 11:00 PM)
            </strong>{" "}
            delivery —{" "}
            <strong className="font-semibold text-[var(--accent-primary)]">
              delivered within 30 minutes
            </strong>{" "}
            of your selected time. Order single bowls anytime or subscribe to
            weekly &amp; monthly meal packs with free daily delivery.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href="#menu"
              className="lime-glow inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-6 text-sm font-bold text-[var(--accent-ink)] transition-transform duration-150 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
            >
              <span>Explore Menu</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <Link
              href="/subscriptions"
              className="glass-panel inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] px-6 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] active:scale-[0.98]"
            >
              <Zap
                className="h-4 w-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <span>Meal Plans · From ₹469</span>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
