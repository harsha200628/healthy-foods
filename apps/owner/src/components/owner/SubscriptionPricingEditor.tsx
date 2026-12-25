"use client";

import { useEffect, useState, type FormEvent } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { CheckCircle2, IndianRupee, Save } from "lucide-react";
import { firestoreDb } from "@/lib/firebase";

interface PricingFormState {
  oatsWeekly: string;
  oatsMonthly: string;
  vegEggWeekly: string;
  vegEggMonthly: string;
  paneerChickenWeekly: string;
  paneerChickenMonthly: string;
}

const DEFAULT_PRICING_FORM: PricingFormState = {
  oatsWeekly: "469",
  oatsMonthly: "1776",
  vegEggWeekly: "719",
  vegEggMonthly: "2619",
  paneerChickenWeekly: "1099",
  paneerChickenMonthly: "4176",
};

const PACK_ROWS: readonly {
  readonly id: string;
  readonly label: string;
  readonly subtitle: string;
  readonly weeklyKey: keyof PricingFormState;
  readonly monthlyKey: keyof PricingFormState;
}[] = [
  {
    id: "oats-sprouts-fruit",
    label: "Oats, Sprouts & Fruit Bowl",
    subtitle: "Oats Bowl · Sprouts Bowl · Fruit Bowl",
    weeklyKey: "oatsWeekly",
    monthlyKey: "oatsMonthly",
  },
  {
    id: "veg-bowl",
    label: "Veg & Egg Bowl",
    subtitle: "Veg Salad Bowl · Egg Salad Bowl",
    weeklyKey: "vegEggWeekly",
    monthlyKey: "vegEggMonthly",
  },
  {
    id: "non-veg-bowl",
    label: "Paneer & Chicken Bowl",
    subtitle: "Paneer Salad Bowl · Chicken Salad Bowl",
    weeklyKey: "paneerChickenWeekly",
    monthlyKey: "paneerChickenMonthly",
  },
] as const;

export function SubscriptionPricingEditor() {
  const [form, setForm] = useState<PricingFormState>(DEFAULT_PRICING_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(firestoreDb, "storeSettings", "subscriptionPricing"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const toInr = (val: unknown, fallback: string) =>
            typeof val === "number" && Number.isFinite(val) && val >= 100
              ? String(Math.round(val / 100))
              : fallback;
          setForm({
            oatsWeekly: toInr(d.oatsWeeklyCents, DEFAULT_PRICING_FORM.oatsWeekly),
            oatsMonthly: toInr(
              d.oatsMonthlyCents,
              DEFAULT_PRICING_FORM.oatsMonthly,
            ),
            vegEggWeekly: toInr(
              d.vegEggWeeklyCents,
              DEFAULT_PRICING_FORM.vegEggWeekly,
            ),
            vegEggMonthly: toInr(
              d.vegEggMonthlyCents,
              DEFAULT_PRICING_FORM.vegEggMonthly,
            ),
            paneerChickenWeekly: toInr(
              d.paneerChickenWeeklyCents,
              DEFAULT_PRICING_FORM.paneerChickenWeekly,
            ),
            paneerChickenMonthly: toInr(
              d.paneerChickenMonthlyCents,
              DEFAULT_PRICING_FORM.paneerChickenMonthly,
            ),
          });
        }
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  function parseInrToCents(raw: string, label: string): number | null {
    const num = Number(raw.trim());
    if (!Number.isFinite(num) || num < 1 || num > 50000) {
      setErrorMsg(`Please enter a valid price (₹1 – ₹50,000) for ${label}.`);
      return null;
    }
    return Math.round(num * 100);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSavedMsg(null);

    const oatsWeeklyCents = parseInrToCents(
      form.oatsWeekly,
      "Oats, Sprouts & Fruit (Weekly)",
    );
    if (oatsWeeklyCents === null) return;
    const oatsMonthlyCents = parseInrToCents(
      form.oatsMonthly,
      "Oats, Sprouts & Fruit (Monthly)",
    );
    if (oatsMonthlyCents === null) return;
    const vegEggWeeklyCents = parseInrToCents(
      form.vegEggWeekly,
      "Veg & Egg (Weekly)",
    );
    if (vegEggWeeklyCents === null) return;
    const vegEggMonthlyCents = parseInrToCents(
      form.vegEggMonthly,
      "Veg & Egg (Monthly)",
    );
    if (vegEggMonthlyCents === null) return;
    const paneerChickenWeeklyCents = parseInrToCents(
      form.paneerChickenWeekly,
      "Paneer & Chicken (Weekly)",
    );
    if (paneerChickenWeeklyCents === null) return;
    const paneerChickenMonthlyCents = parseInrToCents(
      form.paneerChickenMonthly,
      "Paneer & Chicken (Monthly)",
    );
    if (paneerChickenMonthlyCents === null) return;

    setSaving(true);
    try {
      await setDoc(doc(firestoreDb, "storeSettings", "subscriptionPricing"), {
        oatsWeeklyCents,
        oatsMonthlyCents,
        vegEggWeeklyCents,
        vegEggMonthlyCents,
        paneerChickenWeeklyCents,
        paneerChickenMonthlyCents,
        updatedAt: serverTimestamp(),
      });
      setSavedMsg("Subscription prices saved! Live customer site updates immediately.");
    } catch (err) {
      console.error("Failed to save subscription pricing", err);
      setErrorMsg(
        "Could not save prices. Ensure updated firestore.rules are deployed and you are signed in as Owner.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
            <IndianRupee className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Edit Subscription Pack Prices
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Changes sync live to your customer storefront and `/subscriptions`
              page.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || saving}
          className="lime-glow inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-5 text-xs font-extrabold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Prices"}</span>
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {PACK_ROWS.map((row) => {
          const monthlyNum = Number(form[row.monthlyKey]);
          const approxBowl =
            Number.isFinite(monthlyNum) && monthlyNum > 0
              ? Math.round(monthlyNum / 24)
              : 0;

          return (
            <div
              key={row.id}
              className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-4"
            >
              <div>
                <p className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                  {row.label}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {row.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    6 Days (₹)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    step={1}
                    required
                    value={form[row.weeklyKey]}
                    onChange={(e) => {
                      setSavedMsg(null);
                      setErrorMsg(null);
                      setForm((prev) => ({
                        ...prev,
                        [row.weeklyKey]: e.target.value,
                      }));
                    }}
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
                  />
                </label>

                <label className="block">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    24 Days (₹)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    step={1}
                    required
                    value={form[row.monthlyKey]}
                    onChange={(e) => {
                      setSavedMsg(null);
                      setErrorMsg(null);
                      setForm((prev) => ({
                        ...prev,
                        [row.monthlyKey]: e.target.value,
                      }));
                    }}
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
                  />
                </label>
              </div>

              <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                Auto calc: ~₹{approxBowl} per bowl (monthly)
              </p>
            </div>
          );
        })}
      </div>

      {savedMsg && (
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedMsg}</span>
        </p>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/12 px-3.5 py-2 text-xs font-semibold text-[var(--danger)]"
        >
          {errorMsg}
        </p>
      )}
    </form>
  );
}
