import Image from "next/image";
import { ArrowDown, Clock, Sparkles } from "lucide-react";
import { resolveAssetUrl } from "@/lib/format";
import type { StoreSettings } from "@/types/domain";
import { Container } from "@/components/ui/Container";

export function HeroSection({
  settings,
  menuCount,
  isLoadingMenu = false,
}: {
  settings: StoreSettings;
  menuCount: number;
  isLoadingMenu?: boolean;
}) {
  return (
    <section aria-labelledby="hero-heading" className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-5 sm:py-9">
      <Container>
        <div className="relative isolate overflow-hidden rounded-[1.75rem] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <div className="grid min-h-[310px] md:min-h-[390px] md:grid-cols-[1.05fr_0.95fr]">
            <div className="relative z-10 flex flex-col justify-center p-6 sm:p-10 lg:p-12">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent-warm)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Freshness in every bowl
              </div>
              <h1 id="hero-heading" className="mt-5 max-w-xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
                Good food.
                <span className="block text-[var(--accent-primary)]">Better every day.</span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-7 text-[var(--text-secondary)] sm:text-base">
                Freshly prepared bowls made with feel-good ingredients, balanced nutrition and plenty of flavour.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href="#menu" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-bold text-[#17120c] transition hover:bg-[var(--accent-warm)]">
                  Explore the menu <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  Morning delivery · 7–9 AM
                </span>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)]">
                <span><strong className="text-[var(--text-primary)]">{isLoadingMenu ? "…" : menuCount}</strong> fresh menu choices</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${settings.isKitchenOpen ? "bg-emerald-400" : "bg-red-400"}`} />
                  {settings.isKitchenOpen ? "Taking orders" : "Orders paused"}
                </span>
              </div>
            </div>
            <div className="relative min-h-[210px] md:min-h-full">
              <Image
                src={resolveAssetUrl("/images/hero-salad.jpg")}
                alt="Fresh colourful House of Bowls salad bowl"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#11110f]/65 via-transparent to-transparent md:bg-gradient-to-l md:from-transparent md:via-[#11110f]/5 md:to-[#1b1a17]" />
              <div className="absolute bottom-4 right-4 rounded-2xl border border-white/20 bg-[#11110f]/75 px-4 py-3 text-right text-white backdrop-blur-md">
                <p className="font-serif text-lg font-semibold">House of Bowls</p>
                <p className="text-[10px] font-medium tracking-[0.16em] text-white/70">FRESH · BALANCED · DELICIOUS</p>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
