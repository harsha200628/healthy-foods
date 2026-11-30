"use client";

import Image from "next/image";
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
  Check,
  CheckCircle2,
  ChevronDown,
  Lock,
  MapPin,
  Plus,
  Sparkles,
} from "lucide-react";
import { firebaseAuth, firestoreDb } from "@/lib/firebase";
import { formatAddressOneLine, saveCustomerAddress } from "@/lib/addresses";
import {
  computeSubscriptionTotalCents,
  formatPrice,
  generateSubscriptionCode,
  resolveAssetUrl,
} from "@/lib/format";
import {
  AddressInputSchema,
  DELIVERY_WINDOWS,
  DELIVERY_WINDOW_LABELS,
  SUBSCRIPTION_PLAN_META,
  type AddressInput,
  type DeliveryWindow,
  type MenuItem,
  type SubscriptionPlanType,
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
    hint: "Your application is waiting for owner acceptance.",
  },
  active: {
    label: "Accepted · Active Plan",
    tone: "green",
    hint: "Approved by Nutri Bowl kitchen! Daily deliveries active on your slot.",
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
    hint: "All plan deliveries completed.",
  },
};

function defaultTomorrowDate(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yyyy = tomorrow.getFullYear();
  const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const dd = String(tomorrow.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function SubscriptionsPage() {
  const idPrefix = useId();
  const { user, profile, addresses, loading } = useCustomerAuth();

  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [subsLoading, setSubsLoading] = useState(true);

  const [planType, setPlanType] = useState<SubscriptionPlanType>("weekly");
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [startDate, setStartDate] = useState<string>(defaultTomorrowDate);
  const [deliveryWindow, setDeliveryWindow] =
    useState<DeliveryWindow>("lunch-1230pm");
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
              itemNumber: String(raw.itemNumber ?? "Item"),
              title: String(raw.title ?? "Nutri Bowl"),
              tagline: String(raw.tagline ?? ""),
              description: String(raw.description ?? ""),
              ingredients: Array.isArray(raw.ingredients)
                ? raw.ingredients.map(String)
                : [],
              dressing: String(raw.dressing ?? ""),
              priceCents: Number(raw.priceCents ?? 14900),
              calories: Number(raw.calories ?? 350),
              proteinGrams: Number(raw.proteinGrams ?? 15),
              prepMinutes: Number(raw.prepMinutes ?? 8),
              dietaryTags: Array.isArray(raw.dietaryTags)
                ? raw.dietaryTags.map(String)
                : [],
              imageUrl: String(raw.imageUrl ?? "/images/peanut-paneer-crunch.jpg"),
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
    if (menu.length > 0 && (!selectedItemId || !menu.some((m) => m.id === selectedItemId))) {
      const defaultBowl =
        menu.find((m) => m.title.toLowerCase().includes("paneer")) ?? menu[0];
      if (defaultBowl) setSelectedItemId(defaultBowl.id);
    }
  }, [menu, selectedItemId]);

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
          return {
            id: d.id,
            subscriptionCode: String(raw.subscriptionCode ?? d.id),
            customerUid: String(raw.customerUid ?? ""),
            customerName: String(raw.customerName ?? ""),
            customerPhone: String(raw.customerPhone ?? ""),
            planType: (raw.planType as SubscriptionPlanType) ?? "weekly",
            planLabel: String(raw.planLabel ?? "Weekly Plan"),
            deliveriesCount: Number(raw.deliveriesCount ?? 6),
            discountPercent: Number(raw.discountPercent ?? 10),
            itemId: String(raw.itemId ?? ""),
            itemTitle: String(raw.itemTitle ?? ""),
            dailyUnitPriceCents: Number(raw.dailyUnitPriceCents ?? 0),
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

  const activeItem = useMemo(
    () => menu.find((m) => m.id === selectedItemId) ?? menu[0] ?? null,
    [menu, selectedItemId],
  );

  const planMeta = SUBSCRIPTION_PLAN_META[planType];
  const pricing = activeItem
    ? computeSubscriptionTotalCents(
        activeItem.priceCents,
        planMeta.deliveriesCount,
        planMeta.discountPercent,
      )
    : null;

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

    if (!activeItem || !pricing) {
      setErrorMsg("Please choose a daily meal item for your subscription.");
      return;
    }

    if (!startDate || startDate.length < 8) {
      setErrorMsg("Please select a valid start date.");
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
        profile?.name?.trim() || chosenAddress.recipientName || "Nutri Bowl Member";
      const customerPhone =
        profile?.phoneNumber?.trim() || chosenAddress.phone || "Mobile User";

      await addDoc(collection(firestoreDb, "subscriptions"), {
        subscriptionCode,
        customerUid: currentUser.uid,
        customerName: customerName.slice(0, 80),
        customerPhone: customerPhone.slice(0, 25),
        planType,
        planLabel: planMeta.label,
        deliveriesCount: planMeta.deliveriesCount,
        discountPercent: planMeta.discountPercent,
        itemId: activeItem.id,
        itemTitle: activeItem.title.slice(0, 100),
        dailyUnitPriceCents: activeItem.priceCents,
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
        "Could not submit your subscription application. Please check your connection and retry.",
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
              Back to Menu
            </Link>

            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                <CalendarCheck2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-serif text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                  Weekly &amp; Monthly Subscriptions
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Subscribe to your daily Nutri Bowl, shake, or toast. Apply in
                  seconds and track kitchen approval live below.
                </p>
              </div>
            </div>
          </div>

          {confirmedCode && (
            <div
              role="status"
              className="rounded-3xl border border-[#b7dfc3] bg-[var(--bg-accent-soft)] p-5 shadow-2xs"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    Application Sent · {confirmedCode}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    Your subscription request has been sent to the Nutri Bowl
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

          {/* Plan Application Form */}
          <form
            onSubmit={handleApplySubscription}
            noValidate
            className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
          >
            {/* Step 1: Weekly vs Monthly */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                1. Choose Plan Duration
              </p>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                {(["weekly", "monthly"] as const).map((key) => {
                  const meta = SUBSCRIPTION_PLAN_META[key];
                  const active = planType === key;
                  const samplePrice = activeItem
                    ? computeSubscriptionTotalCents(
                        activeItem.priceCents,
                        meta.deliveriesCount,
                        meta.discountPercent,
                      )
                    : null;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPlanType(key)}
                      aria-pressed={active}
                      className={`relative flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--bg-accent-soft)]/55 ring-1 ring-[var(--accent-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-serif text-base font-bold text-[var(--text-primary)]">
                          {meta.shortLabel}
                        </span>
                        <Badge tone={key === "monthly" ? "warm" : "green"}>
                          Save {meta.discountPercent}%
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {meta.cadence}
                      </p>
                      {samplePrice && (
                        <div className="mt-3 flex items-baseline gap-2">
                          <span className="font-serif text-xl font-bold text-[var(--accent-primary)]">
                            {formatPrice(samplePrice.discountedTotalCents)}
                          </span>
                          <span className="text-xs text-[var(--text-muted)] line-through">
                            {formatPrice(samplePrice.regularTotalCents)}
                          </span>
                        </div>
                      )}
                      <ul className="mt-2.5 space-y-1">
                        {meta.perks.map((perk) => (
                          <li
                            key={perk}
                            className="inline-flex w-full items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            <Check
                              className="h-3 w-3 shrink-0 text-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select Primary Daily Item */}
            <div className="border-t border-[var(--border-subtle)] pt-5">
              <label
                htmlFor={`${idPrefix}-item`}
                className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
              >
                2. Choose Primary Daily Bowl / Shake
              </label>

              {menuLoading ? (
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Loading live menu items...
                </p>
              ) : menu.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Menu items are currently updating. Please check back shortly.
                </p>
              ) : (
                <div className="mt-2.5 space-y-3">
                  <div className="relative">
                    <select
                      id={`${idPrefix}-item`}
                      value={selectedItemId}
                      onChange={(e) => setSelectedItemId(e.target.value)}
                      className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 pr-10 text-sm font-semibold text-[var(--text-primary)]"
                    >
                      {menu.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({item.itemNumber}) —{" "}
                          {formatPrice(item.priceCents)}/day
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                  </div>

                  {activeItem && pricing && (
                    <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-3">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-surface)]">
                        <Image
                          src={resolveAssetUrl(activeItem.imageUrl)}
                          alt={activeItem.title}
                          fill
                          unoptimized
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {activeItem.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {activeItem.proteinGrams}g protein ·{" "}
                          {activeItem.calories} kcal ·{" "}
                          {formatPrice(pricing.effectiveDailyCents)}/day on plan
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)]">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          <span>
                            You save {formatPrice(pricing.savingsCents)} over{" "}
                            {planMeta.deliveriesCount} deliveries
                          </span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 3: Start Date, Delivery Slot & Notes */}
            <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-start`}
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  3. Preferred Start Date
                </label>
                <input
                  id={`${idPrefix}-start`}
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-slot`}
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  Daily Delivery Window
                </label>
                <div className="relative mt-1.5">
                  <select
                    id={`${idPrefix}-slot`}
                    value={deliveryWindow}
                    onChange={(e) =>
                      setDeliveryWindow(e.target.value as DeliveryWindow)
                    }
                    className="min-h-11 w-full appearance-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 pr-10 text-sm font-medium text-[var(--text-primary)]"
                  >
                    {DELIVERY_WINDOWS.map((win) => (
                      <option key={win} value={win}>
                        {DELIVERY_WINDOW_LABELS[win]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-note`}
                className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Rotation / Spice Preference (Optional)
              </label>
              <input
                id={`${idPrefix}-note`}
                type="text"
                maxLength={300}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="e.g., Alternate Paneer & Chana bowls, extra lemon, no onion..."
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {/* Step 4: Delivery Address & Auth Check */}
            <div className="border-t border-[var(--border-subtle)] pt-5">
              {loading ? (
                <p className="text-sm text-[var(--text-muted)]">
                  Checking your account session...
                </p>
              ) : !user ? (
                <div className="rounded-2xl border border-[#c4e3cc] bg-[var(--bg-accent-soft)] p-4">
                  <p className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                    <Lock
                      className="h-4 w-4 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <span>Sign in to apply for a subscription</span>
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Use your registered mobile number and password so the kitchen
                    can deliver to your saved address and contact you cleanly.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href="/login"
                      className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--accent-primary-hover)]"
                    >
                      Sign In with Password
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex min-h-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-white px-4 text-xs font-bold text-[var(--text-primary)]"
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
                      <span>4. Delivery Address</span>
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
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
              >
                {errorMsg}
              </p>
            )}

            <Button
              type="submit"
              disabled={!user || !activeItem || !pricing || submitting}
              className="w-full"
            >
              {submitting
                ? "Submitting Application..."
                : pricing
                  ? `Apply for ${planMeta.shortLabel} · ${formatPrice(pricing.discountedTotalCents)}`
                  : "Apply for Subscription"}
            </Button>
          </form>

          {/* My Applied Subscriptions Live Status */}
          <section aria-labelledby="my-subs-heading" className="space-y-3">
            <div>
              <h2
                id="my-subs-heading"
                className="font-serif text-xl font-bold text-[var(--text-primary)]"
              >
                My Subscriptions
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
                Sign in above to view your active or pending meal plans.
              </div>
            ) : subscriptions.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
                You haven&apos;t applied for a Weekly or Monthly plan yet.
                Choose a plan above to get started!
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
                            {sub.deliveriesCount} deliveries · Save{" "}
                            {sub.discountPercent}%
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-2 rounded-2xl bg-[var(--bg-elevated)]/65 p-3.5 text-xs sm:grid-cols-2">
                        <div>
                          <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Daily Item
                          </p>
                          <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                            {sub.itemTitle} ({formatPrice(sub.dailyUnitPriceCents)}
                            /day regular)
                          </p>
                        </div>
                        <div>
                          <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Start &amp; Slot
                          </p>
                          <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                            Starts {sub.startDate} · {sub.deliverySlot}
                          </p>
                        </div>
                        <div className="sm:col-span-2">
                          <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Delivery Address
                          </p>
                          <p className="mt-0.5 text-[var(--text-secondary)]">
                            {sub.deliveryAddress.label} —{" "}
                            {formatAddressOneLine(sub.deliveryAddress)}
                          </p>
                        </div>
                      </div>

                      {sub.customerNote && (
                        <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
                          <strong>Your Note:</strong> {sub.customerNote}
                        </p>
                      )}

                      {sub.ownerNote && (
                        <p className="mt-2 rounded-xl border border-[#b7dfc3] bg-[var(--bg-accent-soft)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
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
