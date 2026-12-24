"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Flame, Sparkles, Zap } from "lucide-react";
import { resolveAssetUrl } from "@/lib/format";
import type { MenuItem, StoreSettings } from "@/types/domain";
import { Container } from "@/components/ui/Container";

export function HeroSection({
  settings,
  items,
  isLoadingMenu = false,
}: {
  settings: StoreSettings;
  items: readonly MenuItem[];
  isLoadingMenu?: boolean;
}) {
  const itemLabel = (i: MenuItem) => `${i.title} ${i.dietaryTags.join(" ")}`;
  const maxVegProtein = items
    .filter((i) => !/non-veg|chicken|egg|meat/i.test(itemLabel(i)))
    .reduce((max, i) => Math.max(max, i.proteinGrams), 0);
  const maxEggProtein = items
    .filter((i) => /egg/i.test(itemLabel(i)))
    .reduce((max, i) => Math.max(max, i.proteinGrams), 0);
  const maxChickenProtein = items
    .filter((i) => /chicken|non-veg|meat/i.test(itemLabel(i)))
    .reduce((max, i) => Math.max(max, i.proteinGrams), 0);
  const overallMaxProtein = items.reduce(
    (max, i) => Math.max(max, i.proteinGrams),
    0,
  );

  const macroCards = [
    {
      label: "Veg Bowls",
      value: maxVegProtein > 0 ? `Up to ${maxVegProtein}g Protein` : "Fresh & Clean",
    },
    {
      label: "Egg Bowls",
      value: maxEggProtein > 0 ? `${maxEggProtein}g Protein` : "Protein Packed",
    },
    {
      label: "Chicken Bowls",
      value: maxChickenProtein > 0 ? `${maxChickenProtein}g Protein` : "High Protein",
    },
  ];

  return (
    <section
      aria-labelledby="hero-heading"
      className="hero-mesh relative overflow-hidden border-b border-[var(--border-subtle)] py-6 sm:py-12 lg:py-16"
    >
      <Container>
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Copy Column */}
          <div className="space-y-4 lg:col-span-6 lg:space-y-6">
            <div className="flex flex-wrap items-center gap-2">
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
                <Sparkles className="h-3 w-3 text-[var(--accent-primary)]" aria-hidden="true" />
                Fresh • Macro-Built • Daily
              </span>
            </div>

            <h1
              id="hero-heading"
              className="font-display text-4xl font-extrabold leading-[1.03] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl"
            >
              <span className="text-[var(--accent-primary)]">Fresh Bowls.</span>{" "}
              Bold Fuel.{" "}
              <span className="text-[var(--accent-primary)]">Every Morning.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Small-batch, protein-packed bowls crafted fresh daily by{" "}
              <strong className="font-semibold text-[var(--text-primary)]">
                {settings.brandName}
              </strong>{" "}
              with morning delivery between{" "}
              <strong className="font-semibold text-[var(--text-primary)]">
                7:00 AM – 9:00 AM
              </strong>
              . Order single bowls anytime or subscribe to weekly &amp; monthly
              meal packs with free daily delivery.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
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
                <Zap className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Meal Plans · From ₹469</span>
              </Link>
            </div>

            {/* Compact live stats bar */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>
                  {isLoadingMenu
                    ? "Loading fresh menu..."
                    : `${items.length} ${items.length === 1 ? "Fresh Bowl" : "Fresh Bowls"}`}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>7:00 AM – 9:00 AM Drop</span>
              </span>
              {overallMaxProtein > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Up to {overallMaxProtein}g Protein</span>
                </span>
              )}
            </div>
          </div>

          {/* Right Showcase Column */}
          <div className="space-y-3 lg:col-span-6">
            <div className="animate-hob-float relative aspect-[16/10] w-full overflow-hidden rounded-[28px] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] sm:aspect-[16/10]">
              <Image
                src={resolveAssetUrl("/images/hero-salad.jpg")}
                alt="House Of Bowls — Fresh daily bowls"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15"
              />
              <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                <Clock className="h-3 w-3 text-[#a8ec5a]" aria-hidden="true" />
                <span>~10 mins fresh prep</span>
              </div>
              <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                <div className="rounded-2xl border border-white/20 bg-black/55 px-3.5 py-2 text-white backdrop-blur-md">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#a8ec5a]">
                    Daily Morning Batch
                  </p>
                  <p className="font-display text-sm font-bold sm:text-base">
                    Delivered Fresh · 7:00 AM – 9:00 AM
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Futuristic Macro Glass Pills */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {macroCards.map((card) => (
                <div
                  key={card.label}
                  className="glass-panel rounded-2xl border border-[var(--border-subtle)] px-2.5 py-2.5 text-center shadow-[var(--shadow-card)] sm:px-3 sm:py-3"
                >
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] sm:text-[10px]">
                    {card.label}
                  </p>
                  <p className="mt-0.5 font-display text-[11px] font-extrabold text-[var(--text-primary)] sm:text-sm">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
