"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock,
  Download,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { DEFAULT_STORE_SETTINGS } from "@/data/starter-menu";
import { firestoreDb } from "@/lib/firebase";
import { computeCartSummary, formatPrice } from "@/lib/format";
import { useSubscriptionPacks } from "@/lib/useSubscriptionPacks";
import type { MenuItem, StoreSettings } from "@/types/domain";
import { Container } from "@/components/ui/Container";
import { HeroSection } from "@/components/storefront/HeroSection";
import { ItemDetailSheet } from "@/components/storefront/ItemDetailSheet";
import { MenuShowcase } from "@/components/storefront/MenuShowcase";
import { usePwaInstall } from "@/components/providers/PwaProvider";
import { MobileTabBar } from "@/components/storefront/MobileTabBar";
import { Navbar } from "@/components/storefront/Navbar";
import { OrderDrawer } from "@/components/storefront/OrderDrawer";
import {
  FloatingSocialDock,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  InstagramIcon,
  WHATSAPP_CUSTOMISE_URL,
  WHATSAPP_NUMBER,
  WHATSAPP_URL,
  WhatsAppIcon,
} from "@/components/storefront/SocialLinks";

const BAG_STORAGE_KEY = "hf_customer_bag_v1";

export function StorefrontClient() {
  const { triggerInstall, isInstalled } = usePwaInstall();
  const subscriptionPacks = useSubscriptionPacks();
  const [menu, setMenu] = useState<readonly MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(BAG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, unknown>;
        const clean: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === "number" && Number.isInteger(v) && v > 0) {
            clean[k] = Math.min(20, v);
          }
        }
        setQuantities(clean);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(quantities));
    } catch {
      // Ignore storage errors
    }
  }, [quantities]);

  useEffect(() => {
    const q = query(
      collection(firestoreDb, "menuItems"),
      orderBy("sortOrder", "asc"),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const liveItems: MenuItem[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            itemNumber: String(raw.itemNumber ?? "Bowl"),
            title: String(raw.title ?? "Fresh Bowl"),
            tagline: String(raw.tagline ?? ""),
            description: String(raw.description ?? ""),
            ingredients: Array.isArray(raw.ingredients)
              ? raw.ingredients.map(String)
              : [],
            dressing: String(raw.dressing ?? ""),
            priceCents: Number(raw.priceCents ?? 12900),
            calories: Number(raw.calories ?? 350),
            proteinGrams: Number(raw.proteinGrams ?? 15),
            prepMinutes: Number(raw.prepMinutes ?? 8),
            dietaryTags: Array.isArray(raw.dietaryTags)
              ? raw.dietaryTags.map(String)
              : [],
            imageUrl: String(raw.imageUrl ?? "/images/bowl-paneer.jpg"),
            isAvailable: Boolean(raw.isAvailable ?? true),
            sortOrder: Number(raw.sortOrder ?? 0),
          };
        });
        setMenu(liveItems);
        setMenuError(null);
        setMenuLoading(false);
      },
      () => {
        setMenuError("Unable to load the menu right now. Please refresh in a moment.");
        setMenuLoading(false);
      },
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(firestoreDb, "storeSettings", "public"),
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data();
        const rawName = String(raw.brandName ?? "").trim();
        const brandName =
          !rawName || rawName === "Healthy Foods" || rawName === "Nutri Bowl"
            ? DEFAULT_STORE_SETTINGS.brandName
            : rawName;
        setSettings({
          brandName,
          tagline: DEFAULT_STORE_SETTINGS.tagline,
          pickupLocation: String(
            raw.pickupLocation ?? DEFAULT_STORE_SETTINGS.pickupLocation,
          ),
          serviceHours: String(
            raw.serviceHours ?? DEFAULT_STORE_SETTINGS.serviceHours,
          ),
          contactEmail: String(
            raw.contactEmail ?? DEFAULT_STORE_SETTINGS.contactEmail,
          ),
          contactHandle: String(
            raw.contactHandle ?? DEFAULT_STORE_SETTINGS.contactHandle,
          ),
          isKitchenOpen: Boolean(
            raw.isKitchenOpen ?? DEFAULT_STORE_SETTINGS.isKitchenOpen,
          ),
        });
      },
      () => {
        // Keep defaults on error
      },
    );

    return () => unsub();
  }, []);

  // Drop stale quantities for items removed from the live menu once loaded
  useEffect(() => {
    if (menuLoading) return;
    const validIds = new Set(menu.map((item) => item.id));
    setQuantities((prev) => {
      let changed = false;
      const next: Record<string, number> = {};
      for (const [id, qty] of Object.entries(prev)) {
        if (validIds.has(id) && qty > 0) {
          next[id] = qty;
        } else if (qty > 0 || id in prev) {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [menu, menuLoading]);

  const { lines, totalCents } = computeCartSummary(menu, quantities);
  const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);

  const handleIncrement = (id: string) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.min(20, (prev[id] ?? 0) + 1),
    }));
  };

  const handleDecrement = (id: string) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] ?? 0) - 1),
    }));
  };

  const handleClearCart = () => {
    setQuantities({});
  };

  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-0">
      <Navbar
        totalItems={totalItems}
        onOpenBag={() => setIsDrawerOpen(true)}
        brandName={settings.brandName}
      />

      <main id="main-content" className="flex-1">
        <HeroSection settings={settings} />

        <MenuShowcase
          items={menu}
          isLoading={menuLoading}
          errorMessage={menuError}
          isKitchenOpen={settings.isKitchenOpen}
          quantities={quantities}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onSelectItem={setSelectedItem}
        />

        {/* High-contrast electric lime Meal Subscription banner */}
        <section
          aria-labelledby="plan-banner-heading"
          className="bg-[var(--bg-banner)] py-10 text-[var(--bg-banner-ink)] sm:py-14"
        >
          <Container className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-80">
                Healthy Meal Subscription · 6-Day Weekly &amp; 24-Day Monthly
              </p>
              <h2
                id="plan-banner-heading"
                className="mt-1 font-display text-2xl font-extrabold sm:text-4xl"
              >
                Pick one pack, or stack multiple sets daily.
              </h2>
              <p className="mt-2 text-sm opacity-85 sm:text-base">
                Mix Oats, Sprouts &amp; Fruit (from{" "}
                {formatPrice(subscriptionPacks[0]?.weeklyPriceCents ?? 46900)}),
                Veg &amp; Egg Bowl (from{" "}
                {formatPrice(subscriptionPacks[1]?.weeklyPriceCents ?? 71900)}),
                and Paneer &amp; Chicken Bowl (from{" "}
                {formatPrice(subscriptionPacks[2]?.weeklyPriceCents ?? 109900)}
                ). Flexible pause &amp; resume, zero delivery charges, delivered
                within 30 min of your Morning 7–11 AM or Evening 5–11 PM slot.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
                {subscriptionPacks.map((pack) => (
                  <span
                    key={pack.id}
                    className="rounded-full bg-black/15 px-3 py-1"
                  >
                    {pack.shortLabel} · ~₹{pack.approxPerBowlInr}/bowl
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:flex-col xl:flex-row">
              <Link
                href="/subscriptions"
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-black/85 px-6 text-sm font-bold text-[#f4faf2] transition-transform duration-150 hover:bg-black active:scale-[0.98]"
              >
                <span>Choose Your Plan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={WHATSAPP_CUSTOMISE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-black/25 bg-white/25 px-5 text-sm font-bold text-[#07140c] transition-colors hover:bg-white/40 active:scale-[0.98]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Customise on WhatsApp</span>
              </a>
            </div>
          </Container>
        </section>

        {/* Minimal 3-column futuristic trust strip */}
        <section
          aria-label="House Of Bowls promise"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas-alt)] py-8 sm:py-10"
        >
          <Container className="grid gap-4 sm:grid-cols-3 sm:gap-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Crafted Fresh Daily
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Zero preservatives. Triple-washed morning prep.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Macro-Balanced Fuel
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Transparent protein and calories on every bowl.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Morning 7–11 AM · Evening 5–11 PM
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Delivered within 30 min of your chosen delivery time.
                </p>
              </div>
            </div>
          </Container>

          {/* Compact WhatsApp & Instagram Quick Connect Bar */}
          <Container className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Connect with House Of Bowls
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] px-4 text-xs font-bold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--accent-ink)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{isInstalled ? "App Installed" : "Save App to Home"}</span>
              </button>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#25D366]/45 bg-[#25D366]/14 px-4 text-xs font-bold text-[#25D366] transition-colors hover:bg-[#25D366] hover:text-[#05180c]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>WhatsApp · {WHATSAPP_NUMBER}</span>
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#E1306C]/45 bg-[#E1306C]/14 px-4 text-xs font-bold text-[#f06292] transition-colors hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:text-white"
              >
                <InstagramIcon className="h-4 w-4" />
                <span>@{INSTAGRAM_HANDLE}</span>
              </a>
            </div>
          </Container>
        </section>
      </main>

      {/* Sticky mobile floating cart pill above bottom tab bar */}
      {totalItems > 0 && !isDrawerOpen && !selectedItem && (
        <div className="fixed inset-x-3 bottom-[78px] z-30 md:hidden">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="lime-glow flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[var(--accent-primary)] px-4 py-3 text-[var(--accent-ink)] active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2 text-xs font-extrabold">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/15 text-xs">
                {totalItems}
              </span>
              <span>
                {totalItems === 1 ? "1 Bowl" : `${totalItems} Bowls`} |{" "}
                {formatPrice(totalCents)}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wide">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>View Bag</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      <FloatingSocialDock
        hideOnMobile={totalItems > 0 || isDrawerOpen || Boolean(selectedItem)}
      />

      <MobileTabBar />

      <ItemDetailSheet
        item={selectedItem}
        quantity={selectedItem ? (quantities[selectedItem.id] ?? 0) : 0}
        isKitchenOpen={settings.isKitchenOpen}
        onClose={() => setSelectedItem(null)}
        onIncrement={handleIncrement}
        onDecrement={handleDecrement}
      />

      <OrderDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        menu={menu}
        isKitchenOpen={settings.isKitchenOpen}
        quantities={quantities}
        onIncrement={handleIncrement}
        onDecrement={handleDecrement}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
