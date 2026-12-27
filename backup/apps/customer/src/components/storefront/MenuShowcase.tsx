"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Clock, Flame, Minus, Plus, Search, X } from "lucide-react";
import { formatPrice, resolveAssetUrl } from "@/lib/format";
import type { MenuItem } from "@/types/domain";
import { Container } from "@/components/ui/Container";

interface MenuShowcaseProps {
  items: readonly MenuItem[];
  isLoading: boolean;
  errorMessage?: string | null;
  isKitchenOpen: boolean;
  quantities: Record<string, number>;
  onIncrement: (id: string) => void;
  onDecrement: (id: string) => void;
  onSelectItem: (item: MenuItem) => void;
}

export function MenuShowcase({
  items,
  isLoading,
  errorMessage,
  isKitchenOpen,
  quantities,
  onIncrement,
  onDecrement,
  onSelectItem,
}: MenuShowcaseProps) {
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [searchText, setSearchText] = useState("");

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const tag of item.dietaryTags) {
        if (tag.trim()) set.add(tag.trim());
      }
    }
    return ["All", ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((item) => {
      const matchesTag =
        selectedTag === "All" || item.dietaryTags.includes(selectedTag);
      if (!matchesTag) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.itemNumber.toLowerCase().includes(q) ||
        item.ingredients.some((ing) => ing.toLowerCase().includes(q)) ||
        item.dietaryTags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, selectedTag, searchText]);

  return (
    <section
      id="menu"
      aria-labelledby="menu-heading"
      className="py-8 sm:py-12"
    >
      <Container>
        {/* Header + Search */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-primary)]">
              Fresh Daily Lineup
            </p>
            <h2
              id="menu-heading"
              className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl"
            >
              {isLoading ? "Today's Menu" : `Today's Menu (${filteredItems.length})`}
            </h2>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search bowls, ingredients..."
              aria-label="Search menu items"
              className="glass-panel h-11 w-full rounded-full border border-[var(--border-subtle)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)]"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Horizontal filter chips */}
        {availableTags.length > 1 && (
          <div
            className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
            role="tablist"
            aria-label="Filter bowls by dietary tag"
          >
            {availableTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTag(tag)}
                  className={`min-h-9 shrink-0 cursor-pointer rounded-full border px-4 text-xs font-bold transition-all ${
                    active
                      ? "lime-glow border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {/* Loading skeletons while live Firestore menu loads (never flashes old starter/deleted items) */}
        {isLoading ? (
          <div
            aria-label="Loading fresh menu"
            aria-busy="true"
            className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4"
          >
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-[var(--shadow-card)] sm:p-3"
              >
                <div>
                  <div className="aspect-square w-full animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
                  <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-[var(--bg-elevated)]" />
                  <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-[var(--bg-elevated)]" />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                  <div className="h-5 w-14 animate-pulse rounded bg-[var(--bg-elevated)]" />
                  <div className="h-9 w-20 animate-pulse rounded-full bg-[var(--bg-elevated)]" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage && items.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            {errorMessage}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            Fresh menu is being updated. Check back shortly!
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No bowls matched your filter.{" "}
            <button
              type="button"
              onClick={() => {
                setSelectedTag("All");
                setSearchText("");
              }}
              className="cursor-pointer font-bold text-[var(--accent-primary)] underline"
            >
              Show all
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filteredItems.map((item) => {
              const qty = quantities[item.id] ?? 0;
              const canOrder = isKitchenOpen && item.isAvailable;
              const isNonVegOrEgg = /non-veg|chicken|egg|meat/i.test(
                `${item.title} ${item.dietaryTags.join(" ")}`,
              );

              return (
                <article
                  key={item.id}
                  className="card-lift flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-card)] sm:p-3"
                >
                  <div>
                    {/* Square high-impact food photo */}
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="group relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-[var(--bg-elevated)] text-left"
                      aria-label={`View details for ${item.title}`}
                    >
                      <Image
                        src={resolveAssetUrl(item.imageUrl)}
                        alt={`${item.itemNumber} — ${item.title}`}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 50vw, 25vw"
                        className={`img-zoom object-cover ${
                          !item.isAvailable ? "opacity-50 grayscale-[40%]" : ""
                        }`}
                      />
                      <span className="absolute left-2 top-2 rounded-full border border-white/25 bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                        {item.itemNumber}
                      </span>
                      {!item.isAvailable && (
                        <span className="absolute inset-x-2 bottom-2 rounded-xl bg-[#b91c1c]/90 py-1 text-center text-[10px] font-bold uppercase tracking-wider text-white">
                          Sold Out
                        </span>
                      )}
                    </button>

                    {/* Veg/Non-Veg + Macro pill row */}
                    <div className="mt-2.5 flex items-center justify-between gap-1">
                      <span
                        className={`inline-flex min-w-0 items-center gap-1 text-[10px] font-bold ${
                          isNonVegOrEgg
                            ? "text-[#f87171]"
                            : "text-[var(--accent-primary)]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-[3px] border ${
                            isNonVegOrEgg
                              ? "border-[#f87171]"
                              : "border-[var(--accent-primary)]"
                          }`}
                          aria-hidden="true"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isNonVegOrEgg
                                ? "bg-[#f87171]"
                                : "bg-[var(--accent-primary)]"
                            }`}
                          />
                        </span>
                        <span className="truncate">
                          {item.proteinGrams}g protein
                        </span>
                      </span>

                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
                        <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                        {item.calories}
                      </span>
                    </div>

                    {/* Bold Bricolage Grotesque title */}
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="mt-1.5 block w-full cursor-pointer text-left"
                    >
                      <h3 className="line-clamp-2 min-h-[2.3rem] font-display text-sm font-bold leading-snug text-[var(--text-primary)] sm:text-base">
                        {item.title}
                      </h3>
                    </button>

                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {item.prepMinutes} mins
                    </p>
                  </div>

                  {/* Price + Futuristic ADD / Stepper */}
                  <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                    <span className="font-display text-sm font-extrabold text-[var(--text-primary)] sm:text-base">
                      {formatPrice(item.priceCents)}
                    </span>

                    {!canOrder ? (
                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-muted)]">
                        {!item.isAvailable ? "Out" : "Closed"}
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id)}
                        aria-label={`Add ${item.title} to bag`}
                        className="lime-glow min-h-8 min-w-[66px] cursor-pointer rounded-full bg-[var(--accent-primary)] px-3.5 py-1 text-xs font-extrabold tracking-wide text-[var(--accent-ink)] transition-transform duration-150 hover:bg-[var(--accent-primary-hover)] active:scale-95"
                      >
                        ADD
                      </button>
                    ) : (
                      <div
                        className="lime-glow inline-flex h-8 items-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                        role="group"
                        aria-label={`${item.title} quantity`}
                      >
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          aria-label={`Remove one ${item.title}`}
                          className="flex h-8 w-7 cursor-pointer items-center justify-center rounded-l-full hover:bg-black/15"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-extrabold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          aria-label={`Add one more ${item.title}`}
                          className="flex h-8 w-7 cursor-pointer items-center justify-center rounded-r-full hover:bg-black/15"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
