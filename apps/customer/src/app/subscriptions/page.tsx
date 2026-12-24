"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lock,
  MapPin,
  Minus,
  Plus,
  SkipForward,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { firebaseAuth, firestoreDb } from "@/lib/firebase";
import { formatAddressOneLine, saveCustomerAddress } from "@/lib/addresses";
import {
  computeWeeklyScheduleTotalCents,
  formatPrice,
  generateSubscriptionCode,
} from "@/lib/format";
import {
  AddressInputSchema,
  DELIVERY_WINDOW_LABELS,
  WEEKLY_SUBSCRIPTION_CONFIG,
  type AddressInput,
  type MenuItem,
  type SubscriptionDayBowlItem,
  type SubscriptionDayItem,
  type SubscriptionRecord,
  type SubscriptionStatus,
} from "@/types/domain";
import { useCustomerAuth } from "@/components/providers/AuthProvider";
import { AddressFormFields } from "@/components/addresses/AddressFormFields";
import { MobileTabBar } from "@/components/storefront/MobileTabBar";
import { Navbar } from "@/components/storefront/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

const EMPTY_NEW_ADDRESS: AddressInput = {
  label: "Hostel / Home",
  recipientName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  landmark: "",
  city: "",
  postalCode: "",
  deliveryNotes: "",
  mapsUrl: "",
  isDefault: false,
};

const SUB_STATUS_META: Record<
  SubscriptionStatus,
  { label: string; tone: "warm" | "green" | "danger" | "neutral"; hint: string }
> = {
  pending: {
    label: "Pending Kitchen Approval",
    tone: "warm",
    hint: "Your 7-day plan application is waiting for owner acceptance.",
  },
  active: {
    label: "Accepted · Active Plan",
    tone: "green",
    hint: "Approved by House Of Bowls kitchen! Daily deliveries follow your 7-day schedule.",
  },
  paused: {
    label: "Paused",
    tone: "neutral",
    hint: "Temporarily paused by the kitchen.",
  },
  declined: {
    label: "Declined",
    tone: "danger",
    hint: "Kitchen could not activate this subscription request.",
  },
  completed: {
    label: "Completed",
    tone: "neutral",
    hint: "All scheduled deliveries for this week are completed.",
  },
};

function summarizeDayItems(
  items: readonly SubscriptionDayBowlItem[],
): Pick<SubscriptionDayItem, "bowlCount" | "unitPriceCents" | "itemTitle"> {
  const selected = items.filter((x) => x.itemId.trim() !== "");
  const bowlCount = selected.reduce((sum, x) => sum + x.quantity, 0);
  const unitPriceCents = selected.reduce(
    (sum, x) => sum + x.unitPriceCents * x.quantity,
    0,
  );
  const itemTitle = selected
    .map((x) => (x.quantity > 1 ? `${x.quantity}× ${x.itemTitle}` : x.itemTitle))
    .join(", ");
  return { bowlCount, unitPriceCents, itemTitle };
}

function buildNext7Days(): SubscriptionDayItem[] {
  const days: SubscriptionDayItem[] = [];
  const now = new Date();

  for (let offset = 1; offset <= WEEKLY_SUBSCRIPTION_CONFIG.totalDays; offset += 1) {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
    );
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const dayLabel = d.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });

    const initialItems: SubscriptionDayBowlItem[] = [
      {
        itemId: "",
        itemTitle: "",
        quantity: 1,
        unitPriceCents: 0,
      },
    ];

    days.push({
      date: dateStr,
      dayLabel,
      skipped: false,
      items: initialItems,
      ...summarizeDayItems(initialItems),
    });
  }

  return days;
}

export default function SubscriptionsPage() {
  const idPrefix = useId();
  const { user, profile, addresses, loading } = useCustomerAuth();

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [subsLoading, setSubsLoading] = useState(true);

  const [schedule, setSchedule] = useState<SubscriptionDayItem[]>([]);
  const deliveryWindow = "morning-7am" as const;
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [addingAddress, setAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState<AddressInput>(EMPTY_NEW_ADDRESS);
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof AddressInput, string>>
  >({});
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(firestoreDb, "menuItems"),
      orderBy("sortOrder", "asc"),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: MenuItem[] = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              itemNumber: String(raw.itemNumber ?? "Bowl"),
              title: String(raw.title ?? "House Of Bowls"),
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
          })
          .filter((item) => item.isAvailable);
        setMenu(list);
        setMenuLoading(false);
      },
      () => {
        setMenuLoading(false);
      },
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    if (menu.length === 0) return;
    setSchedule((prev) => {
      if (prev.length === WEEKLY_SUBSCRIPTION_CONFIG.totalDays) {
        return prev;
      }
      return buildNext7Days();
    });
  }, [menu]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      if (def) setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (profile && !newAddress.recipientName) {
      setNewAddress((prev) => ({
        ...prev,
        recipientName: profile.name,
        phone: profile.phoneNumber,
      }));
    }
  }, [profile, newAddress.recipientName]);

  useEffect(() => {
    if (loading) return;
    const currentUser = user ?? firebaseAuth.currentUser;
    if (!currentUser) {
      setSubscriptions([]);
      setSubsLoading(false);
      return;
    }

    const q = query(
      collection(firestoreDb, "subscriptions"),
      where("customerUid", "==", currentUser.uid),
      orderBy("createdAt", "desc"),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SubscriptionRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          const created = raw.createdAt as { toMillis?: () => number } | null;
          const rawSchedule = Array.isArray(raw.schedule) ? raw.schedule : [];
          const cleanSchedule: SubscriptionDayItem[] = rawSchedule.map((entry) => {
            const e = (entry ?? {}) as Record<string, unknown>;
            const rawItems = Array.isArray(e.items) ? e.items : [];
            const items: SubscriptionDayBowlItem[] = rawItems.map((it) => {
              const row = (it ?? {}) as Record<string, unknown>;
              return {
                itemId: String(row.itemId ?? ""),
                itemTitle: String(row.itemTitle ?? ""),
                quantity: Number(row.quantity ?? 1),
                unitPriceCents: Number(row.unitPriceCents ?? 0),
              };
            });
            return {
              date: String(e.date ?? ""),
              dayLabel: String(e.dayLabel ?? ""),
              skipped: Boolean(e.skipped ?? false),
              bowlCount: Number(e.bowlCount ?? (e.skipped ? 0 : 1)),
              items,
              itemTitle: String(e.itemTitle ?? ""),
              unitPriceCents: Number(e.unitPriceCents ?? 0),
            };
          });
          return {
            id: d.id,
            subscriptionCode: String(raw.subscriptionCode ?? d.id),
            customerUid: String(raw.customerUid ?? ""),
            customerName: String(raw.customerName ?? ""),
            customerPhone: String(raw.customerPhone ?? ""),
            planType: "weekly",
            planLabel: String(raw.planLabel ?? WEEKLY_SUBSCRIPTION_CONFIG.label),
            activeDaysCount: Number(raw.activeDaysCount ?? 7),
            skippedDaysCount: Number(raw.skippedDaysCount ?? 0),
            totalBowlsCount: Number(
              raw.totalBowlsCount ?? raw.activeDaysCount ?? 7,
            ),
            discountPercent: Number(
              raw.discountPercent ?? WEEKLY_SUBSCRIPTION_CONFIG.discountPercent,
            ),
            schedule: cleanSchedule,
            totalCents: Number(raw.totalCents ?? 0),
            startDate: String(raw.startDate ?? ""),
            deliverySlot: String(raw.deliverySlot ?? ""),
            deliveryAddress:
              raw.deliveryAddress as SubscriptionRecord["deliveryAddress"],
            customerNote: String(raw.customerNote ?? ""),
            status: (raw.status as SubscriptionStatus) ?? "pending",
            ownerNote: String(raw.ownerNote ?? ""),
            createdAtMs: created?.toMillis ? created.toMillis() : Date.now(),
          };
        });
        setSubscriptions(list);
        setSubsLoading(false);
      },
      () => {
        setSubsLoading(false);
      },
    );

    return () => unsub();
  }, [user, loading]);

  const pricing = useMemo(
    () =>
      computeWeeklyScheduleTotalCents(
        schedule,
        WEEKLY_SUBSCRIPTION_CONFIG.discountPercent,
      ),
    [schedule],
  );

  function updateDayItems(
    dayIndex: number,
    updater: (items: readonly SubscriptionDayBowlItem[]) => SubscriptionDayBowlItem[],
  ) {
    setSchedule((prev) =>
      prev.map((day, idx) => {
        if (idx !== dayIndex) return day;
        const nextItems = updater(day.items);
        return {
          ...day,
          items: nextItems,
          ...summarizeDayItems(nextItems),
        };
      }),
    );
  }

  function handleDayLineBowlChange(
    dayIndex: number,
    lineIndex: number,
    itemId: string,
  ) {
    setErrorMsg(null);
    if (!itemId) {
      updateDayItems(dayIndex, (items) =>
        items.map((line, lIdx) =>
          lIdx === lineIndex
            ? {
                ...line,
                itemId: "",
                itemTitle: "",
                unitPriceCents: 0,
              }
            : line,
        ),
      );
      return;
    }

    const chosen = menu.find((m) => m.id === itemId);
    if (!chosen) return;
    updateDayItems(dayIndex, (items) =>
      items.map((line, lIdx) =>
        lIdx === lineIndex
          ? {
              ...line,
              itemId: chosen.id,
              itemTitle: chosen.title,
              unitPriceCents: chosen.priceCents,
            }
          : line,
      ),
    );
  }

  function handleDayLineQty(dayIndex: number, lineIndex: number, delta: number) {
    updateDayItems(dayIndex, (items) => {
      const totalBefore = items
        .filter((x) => x.itemId !== "")
        .reduce((s, x) => s + x.quantity, 0);
      if (delta > 0 && totalBefore >= WEEKLY_SUBSCRIPTION_CONFIG.maxBowlsPerDay) {
        return [...items];
      }
      return items.map((line, lIdx) =>
        lIdx === lineIndex
          ? { ...line, quantity: Math.max(1, line.quantity + delta) }
          : line,
      );
    });
  }

  function handleAddBowlToDay(dayIndex: number) {
    if (menu.length === 0) return;
    updateDayItems(dayIndex, (items) => {
      const totalBowls = items
        .filter((x) => x.itemId !== "")
        .reduce((s, x) => s + x.quantity, 0);
      if (totalBowls >= WEEKLY_SUBSCRIPTION_CONFIG.maxBowlsPerDay) {
        return [...items];
      }
      return [
        ...items,
        {
          itemId: "",
          itemTitle: "",
          quantity: 1,
          unitPriceCents: 0,
        },
      ];
    });
  }

  function handleRemoveBowlFromDay(dayIndex: number, lineIndex: number) {
    updateDayItems(dayIndex, (items) => {
      if (items.length <= 1) return [...items];
      return items.filter((_, lIdx) => lIdx !== lineIndex);
    });
  }

  function handleToggleSkipDay(dayIndex: number) {
    setErrorMsg(null);
    setSchedule((prev) => {
      const target = prev[dayIndex];
      if (!target) return prev;
      const currentSkips = prev.filter((d) => d.skipped).length;
      if (
        !target.skipped &&
        currentSkips >= WEEKLY_SUBSCRIPTION_CONFIG.maxSkipsPerWeek
      ) {
        return prev;
      }
      return prev.map((day, idx) =>
        idx === dayIndex ? { ...day, skipped: !day.skipped } : day,
      );
    });
  }

  async function handleSaveNewAddress() {
    setAddressErrors({});
    const currentUser = user ?? firebaseAuth.currentUser;
    if (!currentUser) return;

    const parsed = AddressInputSchema.safeParse(newAddress);
    if (!parsed.success) {
      const errs: Partial<Record<keyof AddressInput, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof AddressInput;
        if (!errs[key]) errs[key] = issue.message;
      }
      setAddressErrors(errs);
      return;
    }

    const savedId = await saveCustomerAddress(currentUser.uid, parsed.data);
    setSelectedAddressId(savedId);
    setAddingAddress(false);
  }

  async function handleApplySubscription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setConfirmedCode(null);

    const currentUser = user ?? firebaseAuth.currentUser;
    if (!currentUser) {
      setErrorMsg("Please sign in with your mobile number to apply for a plan.");
      return;
    }

    if (schedule.length !== WEEKLY_SUBSCRIPTION_CONFIG.totalDays) {
      setErrorMsg("Menu is still loading. Please wait a moment.");
      return;
    }

    if (pricing.skippedDaysCount > WEEKLY_SUBSCRIPTION_CONFIG.maxSkipsPerWeek) {
      setErrorMsg("You can skip at most 2 days per week.");
      return;
    }

    for (let i = 0; i < schedule.length; i += 1) {
      const day = schedule[i];
      if (!day || day.skipped) continue;
      if (day.bowlCount === 0 || day.items.some((item) => !item.itemId)) {
        setErrorMsg(
          `Please select a bowl for Day ${i + 1} (${day.dayLabel}), or click Skip Day / remove extra blank row.`,
        );
        return;
      }
    }

    if (pricing.activeDaysCount < 5 || pricing.discountedTotalCents <= 0) {
      setErrorMsg("At least 5 active days are required in your weekly plan.");
      return;
    }

    const chosenAddress = addresses.find((a) => a.id === selectedAddressId);
    if (!chosenAddress) {
      setErrorMsg("Please select or add a delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const subscriptionCode = generateSubscriptionCode();
      const customerName =
        profile?.name?.trim() || chosenAddress.recipientName || "HOB Member";
      const customerPhone =
        profile?.phoneNumber?.trim() || chosenAddress.phone || "Mobile User";
      const startDate = schedule[0]?.date ?? "";

      await addDoc(collection(firestoreDb, "subscriptions"), {
        subscriptionCode,
        customerUid: currentUser.uid,
        customerName: customerName.slice(0, 80),
        customerPhone: customerPhone.slice(0, 25),
        planType: "weekly",
        planLabel: WEEKLY_SUBSCRIPTION_CONFIG.label,
        activeDaysCount: pricing.activeDaysCount,
        skippedDaysCount: pricing.skippedDaysCount,
        totalBowlsCount: pricing.totalBowlsCount,
        discountPercent: WEEKLY_SUBSCRIPTION_CONFIG.discountPercent,
        schedule: schedule.map((d) => ({
          date: d.date,
          dayLabel: d.dayLabel,
          skipped: d.skipped,
          bowlCount: d.skipped ? 0 : d.bowlCount,
          items: d.skipped
            ? []
            : d.items.map((item) => ({
                itemId: item.itemId,
                itemTitle: item.itemTitle.slice(0, 100),
                quantity: item.quantity,
                unitPriceCents: item.unitPriceCents,
              })),
          itemTitle: d.skipped ? "Skipped" : d.itemTitle.slice(0, 240),
          unitPriceCents: d.skipped ? 0 : d.unitPriceCents,
        })),
        totalCents: pricing.discountedTotalCents,
        startDate,
        deliverySlot: DELIVERY_WINDOW_LABELS[deliveryWindow],
        deliveryAddress: {
          label: chosenAddress.label,
          recipientName: chosenAddress.recipientName,
          phone: chosenAddress.phone,
          addressLine1: chosenAddress.addressLine1,
          addressLine2: chosenAddress.addressLine2 ?? "",
          landmark: chosenAddress.landmark ?? "",
          city: chosenAddress.city,
          postalCode: chosenAddress.postalCode,
          deliveryNotes: chosenAddress.deliveryNotes ?? "",
          mapsUrl: chosenAddress.mapsUrl ?? "",
        },
        customerNote: customerNote.trim().slice(0, 300),
        status: "pending",
        ownerNote: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCustomerNote("");
      setConfirmedCode(subscriptionCode);
    } catch (err) {
      console.error("Failed to create subscription", err);
      setErrorMsg(
        "Could not submit your weekly subscription application. Please check your connection and retry.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-28 md:pb-12">
      <Navbar />

      <main id="main-content" className="py-6 sm:py-10">
        <Container className="max-w-3xl space-y-6">
          <div>
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Single Bowl Menu
            </Link>

            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                <CalendarCheck2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                    Weekly Bowl Plan (Next 7 Days)
                  </h1>
                  <Badge tone="green">Save 10%</Badge>
                </div>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Starts tomorrow with morning delivery{" "}
                  <strong>7:00 AM – 9:00 AM</strong>. Pick one or multiple
                  bowls for each day (up to 2 skips per week), and submit for
                  kitchen approval.
                </p>
              </div>
            </div>
          </div>

          {confirmedCode && (
            <div
              role="status"
              className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] p-5 shadow-2xs"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    Weekly Plan Applied · {confirmedCode}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    Your 7-day bowl schedule has been sent to the House Of Bowls
                    kitchen for approval.
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Once the owner accepts it, status below updates live from{" "}
                    <strong>Pending Kitchen Approval</strong> to{" "}
                    <strong>Accepted · Active Plan</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Weekly 7-Day Custom Schedule Form */}
          <form
            onSubmit={handleApplySubscription}
            noValidate
            className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  1. Customize Your Next 7 Days (Starts Tomorrow)
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Add 1 or multiple bowls per day (e.g., Chicken + Paneer +
                  Fruits), or skip up to <strong>2 days</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="green">{pricing.totalBowlsCount} bowls total</Badge>
                <Badge
                  tone={
                    pricing.skippedDaysCount >=
                    WEEKLY_SUBSCRIPTION_CONFIG.maxSkipsPerWeek
                      ? "warm"
                      : "neutral"
                  }
                >
                  Skips: {pricing.skippedDaysCount} /{" "}
                  {WEEKLY_SUBSCRIPTION_CONFIG.maxSkipsPerWeek}
                </Badge>
              </div>
            </div>

            {menuLoading ? (
              <p className="text-sm text-[var(--text-muted)]">
                Loading live bowls...
              </p>
            ) : menu.length === 0 ? (
              <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 text-sm text-[var(--text-secondary)]">
                Menu items are currently being updated. Check back shortly to
                schedule your weekly bowls!
              </p>
            ) : (
              <div className="space-y-3">
                {schedule.map((day, idx) => {
                  const skipLimitReached =
                    !day.skipped &&
                    pricing.skippedDaysCount >=
                      WEEKLY_SUBSCRIPTION_CONFIG.maxSkipsPerWeek;

                  return (
                    <div
                      key={day.date}
                      className={`space-y-2.5 rounded-2xl border p-3.5 transition-colors ${
                        day.skipped
                          ? "border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/45 opacity-80"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                            Day {idx + 1}
                          </span>
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {day.dayLabel}
                          </span>
                          {day.skipped ? (
                            <Badge tone="neutral">Skipped</Badge>
                          ) : day.bowlCount === 0 ? (
                            <Badge tone="warm">Select a bowl</Badge>
                          ) : (
                            <Badge tone="green">
                              {day.bowlCount}{" "}
                              {day.bowlCount === 1 ? "bowl" : "bowls"} ·{" "}
                              {formatPrice(day.unitPriceCents)}
                            </Badge>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={skipLimitReached}
                          onClick={() => handleToggleSkipDay(idx)}
                          title={
                            skipLimitReached
                              ? "Maximum 2 skips allowed per week"
                              : day.skipped
                                ? "Restore this day"
                                : "Skip this day"
                          }
                          className={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                            day.skipped
                              ? "border-[var(--accent-primary)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]"
                              : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                          }`}
                        >
                          {day.skipped ? (
                            <>
                              <Undo2 className="h-3 w-3" aria-hidden="true" />
                              <span>Unskip</span>
                            </>
                          ) : (
                            <>
                              <SkipForward
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Skip Day</span>
                            </>
                          )}
                        </button>
                      </div>

                      {day.skipped ? (
                        <div className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-muted)]">
                          No delivery scheduled for {day.dayLabel}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {day.items.map((line, lIdx) => (
                            <div
                              key={`${day.date}-${lIdx}`}
                              className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
                            >
                              <div className="relative min-w-0 flex-1">
                                <select
                                  aria-label={`Choose bowl ${lIdx + 1} for ${day.dayLabel}`}
                                  value={line.itemId}
                                  onChange={(e) =>
                                    handleDayLineBowlChange(
                                      idx,
                                      lIdx,
                                      e.target.value,
                                    )
                                  }
                                  className={`min-h-10 w-full appearance-none rounded-xl border bg-[var(--bg-surface)] px-3 pr-8 text-xs font-semibold sm:text-sm ${
                                    line.itemId
                                      ? "border-[var(--border-strong)] text-[var(--text-primary)]"
                                      : "border-[var(--accent-warm)] text-[var(--text-muted)]"
                                  }`}
                                >
                                  <option value="">Please select a bowl</option>
                                  {menu.map((item) => (
                                    <option key={item.id} value={item.id}>
                                      {item.title} —{" "}
                                      {formatPrice(item.priceCents)}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown
                                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                                  aria-hidden="true"
                                />
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <div
                                  className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]"
                                  role="group"
                                  aria-label={`Quantity for ${line.itemTitle || "bowl"} on ${day.dayLabel}`}
                                >
                                  <button
                                    type="button"
                                    disabled={!line.itemId || line.quantity <= 1}
                                    onClick={() =>
                                      handleDayLineQty(idx, lIdx, -1)
                                    }
                                    aria-label="Decrease quantity"
                                    className="flex h-10 w-8 cursor-pointer items-center justify-center rounded-l-xl text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40"
                                  >
                                    <Minus
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                  <span className="min-w-6 text-center text-xs font-bold text-[var(--text-primary)]">
                                    {line.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={
                                      !line.itemId ||
                                      day.bowlCount >=
                                        WEEKLY_SUBSCRIPTION_CONFIG.maxBowlsPerDay
                                    }
                                    onClick={() =>
                                      handleDayLineQty(idx, lIdx, 1)
                                    }
                                    aria-label="Increase quantity"
                                    className="flex h-10 w-8 cursor-pointer items-center justify-center rounded-r-xl text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40"
                                  >
                                    <Plus
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>

                                {day.items.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveBowlFromDay(idx, lIdx)
                                    }
                                    aria-label={`Remove ${line.itemTitle} from ${day.dayLabel}`}
                                    className="flex h-10 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/12 text-[var(--danger)] hover:bg-[var(--danger)]/20"
                                  >
                                    <Trash2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}

                          {day.bowlCount <
                            WEEKLY_SUBSCRIPTION_CONFIG.maxBowlsPerDay && (
                            <button
                              type="button"
                              onClick={() => handleAddBowlToDay(idx)}
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Add another bowl for {day.dayLabel}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Dynamic 7-Day Price Summary */}
            {schedule.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)]/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      {pricing.totalBowlsCount}{" "}
                      {pricing.totalBowlsCount === 1 ? "Bowl" : "Bowls"} across{" "}
                      {pricing.activeDaysCount} Active Days ·{" "}
                      {pricing.skippedDaysCount} Skipped
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                      <Sparkles
                        className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span>
                        10% Weekly Plan discount saves you{" "}
                        {formatPrice(pricing.savingsCents)}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="mr-2 text-xs text-[var(--text-muted)] line-through">
                      {formatPrice(pricing.regularTotalCents)}
                    </span>
                    <span className="font-serif text-2xl font-bold text-[var(--accent-primary)]">
                      {formatPrice(pricing.discountedTotalCents)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Delivery Window & Optional Note */}
            <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
              <div>
                <p className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  2. Daily Delivery Window
                </p>
                <div className="mt-1.5 flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 text-sm font-semibold text-[var(--text-primary)]">
                  <Clock
                    className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>{DELIVERY_WINDOW_LABELS["morning-7am"]}</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-note`}
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  Spice / Prep Note (Optional)
                </label>
                <input
                  id={`${idPrefix}-note`}
                  type="text"
                  maxLength={300}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="e.g., Less spicy, extra lemon, no onion..."
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            {/* Step 3: Delivery Address & Auth Check */}
            <div className="border-t border-[var(--border-subtle)] pt-5">
              {loading ? (
                <p className="text-sm text-[var(--text-muted)]">
                  Checking your account session...
                </p>
              ) : !user ? (
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] p-4">
                  <p className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                    <Lock
                      className="h-4 w-4 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <span>Sign in to apply for your Weekly Plan</span>
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Use your registered mobile number and password so the kitchen
                    can deliver to your saved address and contact you cleanly.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/login"
                      className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-ink)] lime-glow hover:bg-[var(--accent-primary-hover)]"
                    >
                      Sign In with Password
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex min-h-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold text-[var(--text-primary)]"
                    >
                      Create Account
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      <MapPin
                        className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span>3. Delivery Address</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAddingAddress((prev) => !prev)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {addingAddress ? "Choose Saved Address" : "Add New Address"}
                      </span>
                    </button>
                  </div>

                  {addingAddress ? (
                    <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-4">
                      <AddressFormFields
                        value={newAddress}
                        onChange={setNewAddress}
                        errors={addressErrors}
                        idPrefix={`${idPrefix}-new-addr`}
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleSaveNewAddress()}
                        >
                          Save &amp; Use Address
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setAddingAddress(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : addresses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-xs text-[var(--text-muted)]">
                      No saved addresses yet. Click &ldquo;Add New Address&rdquo;
                      above to save your delivery location.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {addresses.map((addr) => {
                        const checked = addr.id === selectedAddressId;
                        return (
                          <label
                            key={addr.id}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-xs transition-colors ${
                              checked
                                ? "border-[var(--accent-primary)] bg-[var(--bg-accent-soft)]/50"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]/40"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`${idPrefix}-address`}
                              checked={checked}
                              onChange={() => setSelectedAddressId(addr.id)}
                              className="mt-0.5 accent-[var(--accent-primary)]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[var(--text-primary)]">
                                  {addr.label}
                                </span>
                                {addr.isDefault && (
                                  <Badge tone="green">Default</Badge>
                                )}
                                <span className="text-[var(--text-muted)]">
                                  · {addr.recipientName} ({addr.phone})
                                </span>
                              </div>
                              <p className="mt-0.5 text-[var(--text-secondary)]">
                                {formatAddressOneLine(addr)}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger)]/12 px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
              >
                {errorMsg}
              </p>
            )}

            <Button
              type="submit"
              disabled={!user || schedule.length !== 7 || submitting}
              className="w-full"
            >
              {submitting
                ? "Submitting Application..."
                : pricing.totalBowlsCount === 0
                  ? "Select Bowls Above to Apply"
                  : `Apply for Weekly Plan (${pricing.totalBowlsCount} Bowls) · ${formatPrice(pricing.discountedTotalCents)}`}
            </Button>
          </form>

          {/* My Applied Subscriptions Live Status */}
          <section aria-labelledby="my-subs-heading" className="space-y-3">
            <div>
              <h2
                id="my-subs-heading"
                className="font-serif text-xl font-bold text-[var(--text-primary)]"
              >
                My Weekly Subscriptions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Status updates automatically as soon as the kitchen owner accepts
                or updates your plan.
              </p>
            </div>

            {subsLoading ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-muted)]">
                Loading your subscriptions...
              </div>
            ) : !user ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
                Sign in above to view your active or pending weekly plans.
              </div>
            ) : subscriptions.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
                You haven&apos;t applied for a Weekly plan yet. Customize your
                next 7 days above to get started!
              </div>
            ) : (
              <div className="space-y-3">
                {subscriptions.map((sub) => {
                  const meta = SUB_STATUS_META[sub.status];
                  return (
                    <article
                      key={sub.id}
                      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                              {sub.subscriptionCode}
                            </span>
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                          </div>
                          <h3 className="mt-1 font-serif text-lg font-bold text-[var(--text-primary)]">
                            {sub.planLabel}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {meta.hint}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-serif text-xl font-bold text-[var(--accent-primary)]">
                            {formatPrice(sub.totalCents)}
                          </p>
                          <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            {sub.totalBowlsCount} bowls · {sub.skippedDaysCount}{" "}
                            skipped · Save {sub.discountPercent}%
                          </p>
                        </div>
                      </div>

                      {sub.schedule.length > 0 && (
                        <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {sub.schedule.map((d) => (
                            <div
                              key={d.date}
                              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                                d.skipped
                                  ? "bg-[var(--bg-elevated)]/60 text-[var(--text-muted)]"
                                  : "bg-[var(--bg-accent-soft)]/50 text-[var(--text-primary)]"
                              }`}
                            >
                              <span className="shrink-0 font-bold">
                                {d.dayLabel}
                                {!d.skipped && ` (${d.bowlCount})`}
                              </span>
                              <span
                                className={`truncate text-right ${
                                  d.skipped ? "italic" : "font-semibold"
                                }`}
                              >
                                {d.skipped ? "Skipped" : d.itemTitle}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 rounded-2xl bg-[var(--bg-elevated)]/65 p-3.5 text-xs">
                        <p className="font-semibold text-[var(--text-primary)]">
                          Starts {sub.startDate} · {sub.deliverySlot}
                        </p>
                        <p className="mt-0.5 text-[var(--text-secondary)]">
                          {sub.deliveryAddress.label} —{" "}
                          {formatAddressOneLine(sub.deliveryAddress)}
                        </p>
                      </div>

                      {sub.customerNote && (
                        <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
                          <strong>Your Note:</strong> {sub.customerNote}
                        </p>
                      )}

                      {sub.ownerNote && (
                        <p className="mt-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
                          <strong>Kitchen Note:</strong> {sub.ownerNote}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </Container>
      </main>

      <MobileTabBar />
    </div>
  );
}
