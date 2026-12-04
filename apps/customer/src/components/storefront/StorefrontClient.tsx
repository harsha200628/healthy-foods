"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { DEFAULT_STORE_SETTINGS } from "@/data/starter-menu";
import { firestoreDb } from "@/lib/firebase";
import { computeCartSummary, formatPrice } from "@/lib/format";
import type { MenuItem, StoreSettings } from "@/types/domain";
import { HeroSection } from "@/components/storefront/HeroSection";
import { ItemDetailSheet } from "@/components/storefront/ItemDetailSheet";
import { MenuShowcase } from "@/components/storefront/MenuShowcase";
import { MobileTabBar } from "@/components/storefront/MobileTabBar";
import { Navbar } from "@/components/storefront/Navbar";
import { OrderDrawer } from "@/components/storefront/OrderDrawer";

const BAG_STORAGE_KEY = "hf_customer_bag_v1";

export function StorefrontClient() {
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
            itemNumber: String(raw.itemNumber ?? "Item"),
            title: String(raw.title ?? "Fresh Salad"),
            tagline: String(raw.tagline ?? ""),
            description: String(raw.description ?? ""),
            ingredients: Array.isArray(raw.ingredients)
              ? raw.ingredients.map(String)
              : [],
            dressing: String(raw.dressing ?? ""),
            priceCents: Number(raw.priceCents ?? 900),
            calories: Number(raw.calories ?? 350),
            proteinGrams: Number(raw.proteinGrams ?? 12),
            prepMinutes: Number(raw.prepMinutes ?? 10),
            dietaryTags: Array.isArray(raw.dietaryTags)
              ? raw.dietaryTags.map(String)
              : [],
            imageUrl: String(raw.imageUrl ?? "/images/salad-item-1.jpg"),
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
    <div className="flex min-h-screen flex-col pb-28 md:pb-8">
      <Navbar
        totalItems={totalItems}
        onOpenBag={() => setIsDrawerOpen(true)}
        brandName={settings.brandName}
      />

      <main id="main-content" className="flex-1">
        <HeroSection
          settings={settings}
          menuCount={menu.length}
          isLoadingMenu={menuLoading}
        />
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
      </main>

      {/* Sticky mobile floating cart pill above bottom tab bar */}
      {totalItems > 0 && !isDrawerOpen && !selectedItem && (
        <div className="fixed inset-x-3 bottom-[76px] z-30 md:hidden">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[var(--accent-primary)] px-4 py-3 text-white shadow-xl ring-1 ring-white/20 active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs">
                {totalItems}
              </span>
              <span>
                {totalItems === 1 ? "1 Item" : `${totalItems} Items`} |{" "}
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
