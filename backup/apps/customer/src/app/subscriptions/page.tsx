"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Leaf,
  Lock,
  MapPin,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { firebaseAuth, firestoreDb } from "@/lib/firebase";
import { formatAddressOneLine, saveCustomerAddress } from "@/lib/addresses";
import {
  computeSubscriptionPacksSummary,
  formatPrice,
  generateSubscriptionCode,
  resolveAssetUrl,
} from "@/lib/format";
import { notifyOwnerNewSubscription } from "@/lib/notify-owner";
import { useSubscriptionPacks } from "@/lib/useSubscriptionPacks";
import {
  AddressInputSchema,
  DELIVERY_WINDOW_LABELS,
  DELIVERY_WINDOW_OPTIONS,
  SUBSCRIPTION_BENEFITS,
  SUBSCRIPTION_DURATIONS,
  SUBSCRIPTION_MAX_SETS_PER_PACK,
  type AddressInput,
  type DeliveryWindow,
  type SubscriptionPackDefinition,
  type SubscriptionPackId,
  type SubscriptionPackSelection,
  type SubscriptionPlanType,
  type SubscriptionRecord,
  type SubscriptionStatus,
} from "@/types/domain";
import { useCustomerAuth } from "@/components/providers/AuthProvider";
import { AddressFormFields } from "@/components/addresses/AddressFormFields";
import { MobileTabBar } from "@/components/storefront/MobileTabBar";
import { Navbar } from "@/components/storefront/Navbar";
import {
  FloatingSocialDock,
  WHATSAPP_CUSTOMISE_URL,
  WHATSAPP_NUMBER,
  WhatsAppIcon,
} from "@/components/storefront/SocialLinks";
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

const INITIAL_SETS_BY_PACK: Record<SubscriptionPackId, number> = {
  "oats-sprouts-fruit": 0,
  "veg-bowl": 0,
  "non-veg-bowl": 0,
};

const INITIAL_BOWLS_BY_PACK: Record<SubscriptionPackId, string[]> = {
  "oats-sprouts-fruit": [],
  "veg-bowl": [],
  "non-veg-bowl": [],
};

const BENEFIT_ICONS = [Sparkles, PauseCircle, Truck, Leaf] as const;

const SUB_STATUS_META: Record<
  SubscriptionStatus,
  { label: string; tone: "warm" | "green" | "danger" | "neutral"; hint: string }
> = {
  pending: {
    label: "Pending Kitchen Approval",
    tone: "warm",
    hint: "Your subscription request is waiting for kitchen acceptance.",
  },
  active: {
    label: "Accepted · Active Plan",
    tone: "green",
    hint: "Approved by House Of Bowls! Fresh packs arrive daily in your chosen time slot.",
  },
  paused: {
    label: "Paused",
    tone: "neutral",
    hint: "Deliveries are paused. Resume anytime to restart morning drops.",
  },
  declined: {
    label: "Declined",
    tone: "danger",
    hint: "Kitchen could not activate this subscription request.",
  },
  completed: {
    label: "Completed",
    tone: "neutral",
    hint: "All scheduled deliveries in this plan are complete.",
  },
};

function toDateInputValue(offsetDays: number): string {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays,
  );
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, "0");
  const dd = String(target.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getPackAccentStyles(
  accent: SubscriptionPackDefinition["accent"],
  isSelected: boolean,
): {
  card: string;
  eyebrow: string;
  glow: string;
  checkBg: string;
} {
  if (accent === "terracotta") {
    return {
      card: isSelected
        ? "border-[#e07b55] bg-[var(--bg-surface)] shadow-[0_0_0_1px_rgba(224,123,85,0.45),0_18px_45px_rgba(224,123,85,0.16)]"
        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#e07b55]/55",
      eyebrow: "border-[#e07b55]/35 bg-[#e07b55]/15 text-[#f09a78]",
      glow: "from-[#e07b55]/18 via-transparent to-transparent",
      checkBg: "bg-[#e07b55] text-white",
    };
  }
  if (accent === "sage") {
    return {
      card: isSelected
        ? "border-[#8fb86e] bg-[var(--bg-surface)] shadow-[0_0_0_1px_rgba(143,184,110,0.45),0_18px_45px_rgba(143,184,110,0.16)]"
        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#8fb86e]/55",
      eyebrow: "border-[#8fb86e]/35 bg-[#8fb86e]/15 text-[#a9d188]",
      glow: "from-[#8fb86e]/18 via-transparent to-transparent",
      checkBg: "bg-[#8fb86e] text-[#08120c]",
    };
  }
  return {
    card: isSelected
      ? "border-[var(--accent-primary)] bg-[var(--bg-surface)] shadow-[0_0_0_1px_var(--accent-primary),0_20px_50px_var(--accent-glow)]"
      : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]",
    eyebrow:
      "border-[var(--border-strong)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]",
    glow: "from-[var(--accent-primary)]/16 via-transparent to-transparent",
    checkBg: "bg-[var(--accent-primary)] text-[var(--accent-ink)]",
  };
}

export default function SubscriptionsPage() {
  const idPrefix = useId();
  const { user, profile, addresses, loading } = useCustomerAuth();
  const subscriptionPacks = useSubscriptionPacks();

  const [planType, setPlanType] = useState<SubscriptionPlanType>("monthly");
  const [setsByPack, setSetsByPack] = useState<
    Record<SubscriptionPackId, number>
  >(INITIAL_SETS_BY_PACK);
  const [selectedBowlsByPack, setSelectedBowlsByPack] = useState<
    Record<SubscriptionPackId, string[]>
  >(INITIAL_BOWLS_BY_PACK);
  const [startDate, setStartDate] = useState<string>(() => toDateInputValue(1));
  const [deliveryWindow, setDeliveryWindow] =
    useState<DeliveryWindow>("morning-7-11");
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [addingAddress, setAddingAddress] = useState(false);
  const [newAddress, setNewAddress] =
    useState<AddressInput>(EMPTY_NEW_ADDRESS);
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof AddressInput, string>>
  >({});
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [subsLoading, setSubsLoading] = useState(true);
  const [togglingSubId, setTogglingSubId] = useState<string | null>(null);

  const minStartDate = useMemo(() => toDateInputValue(1), []);
  const maxStartDate = useMemo(() => toDateInputValue(30), []);

  const summary = useMemo(
    () =>
      computeSubscriptionPacksSummary(planType, setsByPack, subscriptionPacks),
    [planType, setsByPack, subscriptionPacks],
  );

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
          const rawPacks = Array.isArray(raw.packs) ? raw.packs : [];
          const cleanPacks: SubscriptionPackSelection[] = rawPacks.map((row) => {
            const p = (row ?? {}) as Record<string, unknown>;
            return {
              packId: String(p.packId ?? "veg-bowl") as SubscriptionPackId,
              packTitle: String(p.packTitle ?? "Meal Pack"),
              shortLabel: String(p.shortLabel ?? "Bowl Pack"),
              setsPerDay: Number(p.setsPerDay ?? 1),
              selectedBowls: Array.isArray(p.selectedBowls)
                ? p.selectedBowls.map(String)
                : [],
              unitPriceCents: Number(p.unitPriceCents ?? 0),
              lineTotalCents: Number(p.lineTotalCents ?? 0),
            };
          });
          const pType: SubscriptionPlanType =
            raw.planType === "weekly" ? "weekly" : "monthly";
          return {
            id: d.id,
            subscriptionCode: String(raw.subscriptionCode ?? d.id),
            customerUid: String(raw.customerUid ?? ""),
            customerName: String(raw.customerName ?? ""),
            customerPhone: String(raw.customerPhone ?? ""),
            planType: pType,
            planLabel: String(
              raw.planLabel ?? SUBSCRIPTION_DURATIONS[pType].label,
            ),
            durationDays: Number(
              raw.durationDays ?? SUBSCRIPTION_DURATIONS[pType].durationDays,
            ),
            packs: cleanPacks,
            totalSetsPerDay: Number(raw.totalSetsPerDay ?? 0),
            totalBowlsCount: Number(raw.totalBowlsCount ?? 0),
            totalCents: Number(raw.totalCents ?? 0),
            startDate: String(raw.startDate ?? ""),
            deliverySlot: String(
              raw.deliverySlot ?? DELIVERY_WINDOW_LABELS["morning-7-11"],
            ),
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

  function syncPackBowls(packId: SubscriptionPackId, nextCount: number) {
    setSelectedBowlsByPack((prev) => {
      const current = prev[packId] ?? [];
      if (nextCount <= 0) return { ...prev, [packId]: [] };
      if (nextCount > current.length) {
        return {
          ...prev,
          [packId]: [
            ...current,
            ...Array.from({ length: nextCount - current.length }, () => ""),
          ],
        };
      }
      return { ...prev, [packId]: current.slice(0, nextCount) };
    });
  }

  function adjustPackSets(packId: SubscriptionPackId, delta: number) {
    setErrorMsg(null);
    setConfirmedCode(null);
    const current = setsByPack[packId] ?? 0;
    const next = Math.max(
      0,
      Math.min(SUBSCRIPTION_MAX_SETS_PER_PACK, current + delta),
    );
    setSetsByPack((prev) => ({ ...prev, [packId]: next }));
    syncPackBowls(packId, next);
  }

  function togglePack(packId: SubscriptionPackId) {
    setErrorMsg(null);
    setConfirmedCode(null);
    const current = setsByPack[packId] ?? 0;
    const next = current > 0 ? 0 : 1;
    setSetsByPack((prev) => ({ ...prev, [packId]: next }));
    syncPackBowls(packId, next);
  }

  function selectBowlForSet(
    packId: SubscriptionPackId,
    setIndex: number,
    bowlName: string,
  ) {
    setErrorMsg(null);
    setConfirmedCode(null);
    setSelectedBowlsByPack((prev) => {
      const list = [...(prev[packId] ?? [])];
      list[setIndex] = bowlName;
      return { ...prev, [packId]: list };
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
      setErrorMsg(
        "Please sign in with your mobile number to subscribe to a plan.",
      );
      return;
    }

    if (summary.selectedPacks.length === 0 || summary.totalSetsPerDay < 1) {
      setErrorMsg(
        "Please select at least one meal pack (and 1 or more sets per day) above.",
      );
      return;
    }

    for (const pack of summary.selectedPacks) {
      const choices = selectedBowlsByPack[pack.packId] ?? [];
      for (let idx = 0; idx < pack.setsPerDay; idx += 1) {
        if (!choices[idx]) {
          setErrorMsg(
            `Please select a bowl for ${pack.shortLabel} (Set ${idx + 1}).`,
          );
          return;
        }
      }
    }

    const chosenAddress = addresses.find((a) => a.id === selectedAddressId);
    if (!chosenAddress) {
      setErrorMsg("Please select or add a delivery address.");
      return;
    }

    const durationMeta = SUBSCRIPTION_DURATIONS[planType];

    setSubmitting(true);
    try {
      const subscriptionCode = generateSubscriptionCode();
      const customerName =
        profile?.name?.trim() || chosenAddress.recipientName || "HOB Member";
      const customerPhone =
        profile?.phoneNumber?.trim() || chosenAddress.phone || "Mobile User";

      const resolvedStartDate = startDate || minStartDate;
      const deliverySlotLabel = DELIVERY_WINDOW_LABELS[deliveryWindow];
      const packsPayload = summary.selectedPacks.map((p) => ({
        packId: p.packId,
        packTitle: p.packTitle,
        shortLabel: p.shortLabel,
        setsPerDay: p.setsPerDay,
        selectedBowls: (selectedBowlsByPack[p.packId] ?? []).slice(
          0,
          p.setsPerDay,
        ),
        unitPriceCents: p.unitPriceCents,
        lineTotalCents: p.lineTotalCents,
      }));
      const deliveryAddressPayload = {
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
      };
      const cleanCustomerNote = customerNote.trim().slice(0, 300);

      await addDoc(collection(firestoreDb, "subscriptions"), {
        subscriptionCode,
        customerUid: currentUser.uid,
        customerName: customerName.slice(0, 80),
        customerPhone: customerPhone.slice(0, 25),
        planType,
        planLabel: durationMeta.label,
        durationDays: durationMeta.durationDays,
        packs: packsPayload,
        totalSetsPerDay: summary.totalSetsPerDay,
        totalBowlsCount: summary.totalBowlsCount,
        totalCents: summary.totalCents,
        startDate: resolvedStartDate,
        deliverySlot: deliverySlotLabel,
        deliveryAddress: deliveryAddressPayload,
        customerNote: cleanCustomerNote,
        status: "pending",
        ownerNote: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      notifyOwnerNewSubscription({
        subscriptionCode,
        customerName: customerName.slice(0, 80),
        customerPhone: customerPhone.slice(0, 25),
        planLabel: durationMeta.label,
        durationDays: durationMeta.durationDays,
        startDate: resolvedStartDate,
        deliverySlot: deliverySlotLabel,
        packs: packsPayload,
        totalSetsPerDay: summary.totalSetsPerDay,
        totalBowlsCount: summary.totalBowlsCount,
        totalCents: summary.totalCents,
        customerNote: cleanCustomerNote,
        deliveryAddress: deliveryAddressPayload,
      });

      setCustomerNote("");
      setSetsByPack(INITIAL_SETS_BY_PACK);
      setSelectedBowlsByPack(INITIAL_BOWLS_BY_PACK);
      setConfirmedCode(subscriptionCode);
    } catch (err) {
      console.error("Failed to create subscription", err);
      setErrorMsg(
        "Could not submit your subscription request. Please check your connection and retry.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTogglePauseResume(sub: SubscriptionRecord) {
    if (sub.status !== "active" && sub.status !== "paused") return;
    const nextStatus: SubscriptionStatus =
      sub.status === "active" ? "paused" : "active";
    setTogglingSubId(sub.id);
    setErrorMsg(null);
    try {
      await updateDoc(doc(firestoreDb, "subscriptions", sub.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("Failed to toggle pause/resume", err);
      setErrorMsg(
        "Could not update pause/resume status right now. Please retry.",
      );
    } finally {
      setTogglingSubId(null);
    }
  }

  const activeDuration = SUBSCRIPTION_DURATIONS[planType];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-32 md:pb-16">
      <Navbar />

      <main id="main-content">
        {/* Futuristic Ambient Hero */}
        <section className="hero-mesh relative overflow-hidden border-b border-[var(--border-subtle)] py-8 sm:py-12">
          <Container className="max-w-6xl">
            <Link
              href="/"
              className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] backdrop-blur-md transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Single Bowls</span>
            </Link>

            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Healthy Meal Subscription</span>
                </div>

                <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight text-[var(--text-primary)] sm:text-5xl">
                  Fresh. Nutritious.{" "}
                  <span className="text-[var(--accent-primary)]">
                    Delivered Daily.
                  </span>
                </h1>

                <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  Pick <strong className="text-[var(--text-primary)]">one or multiple packs</strong>{" "}
                  below and choose{" "}
                  <strong className="text-[var(--text-primary)]">
                    one or multiple sets per day
                  </strong>
                  . Every subscription arrives fresh between{" "}
                  <strong className="text-[var(--text-primary)]">
                    Morning (7–11 AM)
                  </strong>{" "}
                  or{" "}
                  <strong className="text-[var(--text-primary)]">
                    Evening (5–11 PM)
                  </strong>{" "}
                  — delivered{" "}
                  <strong className="text-[var(--accent-primary)]">
                    within 30 minutes
                  </strong>{" "}
                  of your selected time, with zero delivery charges.
                </p>
              </div>

              {/* Futuristic Weekly / Monthly Switcher */}
              <div
                role="radiogroup"
                aria-label="Subscription duration"
                className="glass-panel inline-flex w-full rounded-full border border-[var(--border-strong)] p-1.5 shadow-[var(--shadow-card)] sm:w-auto"
              >
                {(["weekly", "monthly"] as const).map((key) => {
                  const cfg = SUBSCRIPTION_DURATIONS[key];
                  const active = planType === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPlanType(key)}
                      className={`inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-extrabold transition-all sm:flex-none sm:px-5 sm:text-sm ${
                        active
                          ? "lime-glow bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span>{cfg.label}</span>
                      {cfg.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            active
                              ? "bg-black/15 text-[var(--accent-ink)]"
                              : "bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]"
                          }`}
                        >
                          {cfg.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </Container>
        </section>

        <Container className="max-w-6xl space-y-10 py-8 sm:py-10">
          {/* Confirmation Banner */}
          {confirmedCode && (
            <div
              role="status"
              className="lime-glow rounded-3xl border border-[var(--accent-primary)] bg-[var(--bg-accent-soft)] p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    Subscription Requested · {confirmedCode}
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                    Your meal pack plan has been sent to the House Of Bowls
                    kitchen for approval.
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Track status live below under{" "}
                    <strong>My Subscriptions</strong>. Once accepted, you can
                    pause or resume anytime.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: 3 Futuristic Multi-Pack Cards */}
          <form onSubmit={handleApplySubscription} noValidate className="space-y-8">
            <section aria-labelledby="packs-heading" className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-primary)]">
                    Step 01 · Mix &amp; Match Varieties
                  </p>
                  <h2
                    id="packs-heading"
                    className="mt-0.5 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl"
                  >
                    Choose your packs &amp; sets per day
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="green">
                    {activeDuration.label} · {activeDuration.cadenceLabel}
                  </Badge>
                  {summary.totalSetsPerDay > 0 && (
                    <Badge tone="warm">
                      {summary.totalSetsPerDay}{" "}
                      {summary.totalSetsPerDay === 1 ? "set" : "sets"}/day
                      selected
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {subscriptionPacks.map((pack) => {
                  const sets = setsByPack[pack.id] ?? 0;
                  const isSelected = sets > 0;
                  const styles = getPackAccentStyles(pack.accent, isSelected);
                  const activePriceCents =
                    planType === "weekly"
                      ? pack.weeklyPriceCents
                      : pack.monthlyPriceCents;
                  const lineTotalCents = activePriceCents * sets;
                  const monthlySavings = Math.max(
                    0,
                    pack.weeklyPriceCents * 4 - pack.monthlyPriceCents,
                  );

                  return (
                    <article
                      key={pack.id}
                      className={`card-lift relative flex flex-col justify-between overflow-hidden rounded-[28px] border p-5 transition-all sm:p-6 ${styles.card}`}
                    >
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${styles.glow}`}
                      />

                      <div className="relative space-y-4">
                        {/* Top Eyebrow + Check */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] ${styles.eyebrow}`}
                            >
                              {pack.shortLabel}
                            </span>
                            {pack.featured && (
                              <span className="inline-flex items-center rounded-full bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--accent-ink)]">
                                Popular
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => togglePack(pack.id)}
                            aria-label={
                              isSelected
                                ? `Remove ${pack.shortLabel} pack`
                                : `Select ${pack.shortLabel} pack`
                            }
                            aria-pressed={isSelected}
                            className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all ${
                              isSelected
                                ? `border-transparent ${styles.checkBg}`
                                : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-transparent hover:border-[var(--accent-primary)]"
                            }`}
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        {/* Overlapping Bowl Photography Showcase */}
                        <div className="flex items-center justify-center py-2">
                          <div className="flex -space-x-5">
                            {pack.images.map((src, idx) => (
                              <div
                                key={src}
                                className={`relative h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] transition-transform duration-300 sm:h-28 sm:w-28 ${
                                  idx === 1
                                    ? "z-10 -translate-y-1 scale-105"
                                    : "opacity-95"
                                }`}
                              >
                                <Image
                                  src={resolveAssetUrl(src)}
                                  alt={pack.varieties[idx] ?? pack.title}
                                  fill
                                  unoptimized
                                  sizes="112px"
                                  className="object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Title & Description */}
                        <div className="text-center">
                          <h3 className="text-balance font-display text-xl font-extrabold leading-tight text-[var(--text-primary)]">
                            {pack.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                            {pack.description}
                          </p>
                        </div>

                        {/* Dual Price Pills Matching Image */}
                        <div className="space-y-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setPlanType("weekly")}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-full border px-4 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                              planType === "weekly"
                                ? "lime-glow border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <span className="uppercase tracking-wide">
                              6 Days (Weekly)
                            </span>
                            <span>{formatPrice(pack.weeklyPriceCents)}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPlanType("monthly")}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-full border px-4 py-2.5 text-xs font-extrabold transition-all sm:text-sm ${
                              planType === "monthly"
                                ? "lime-glow border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <span className="uppercase tracking-wide">
                              24 Days (Monthly)
                            </span>
                            <span>{formatPrice(pack.monthlyPriceCents)}</span>
                          </button>

                          <p className="pt-0.5 text-center text-xs font-bold text-[var(--text-secondary)]">
                            ~₹{pack.approxPerBowlInr} per bowl{" "}
                            <span className="font-medium text-[var(--text-muted)]">
                              · Save {formatPrice(monthlySavings)}/mo vs weekly
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Multi-Set / Day Selector */}
                      <div className="relative mt-5 border-t border-[var(--border-subtle)] pt-4">
                        {!isSelected ? (
                          <button
                            type="button"
                            onClick={() => adjustPackSets(pack.id, 1)}
                            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)] transition-all hover:border-[var(--accent-primary)] hover:bg-[var(--bg-accent-soft)] hover:text-[var(--accent-primary)] active:scale-[0.98]"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Add Pack · 1 Set / Day</span>
                          </button>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Sets per day
                              </span>
                              <div
                                className="inline-flex h-10 items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-0.5"
                                role="group"
                                aria-label={`Sets per day for ${pack.shortLabel}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => adjustPackSets(pack.id, -1)}
                                  aria-label={`Decrease sets for ${pack.shortLabel}`}
                                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                                >
                                  <Minus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                                <span className="min-w-12 text-center font-display text-sm font-extrabold text-[var(--text-primary)]">
                                  {sets} {sets === 1 ? "set" : "sets"}
                                </span>
                                <button
                                  type="button"
                                  disabled={
                                    sets >= SUBSCRIPTION_MAX_SETS_PER_PACK
                                  }
                                  onClick={() => adjustPackSets(pack.id, 1)}
                                  aria-label={`Increase sets for ${pack.shortLabel}`}
                                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
                                >
                                  <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-accent-soft)] px-3.5 py-2 text-xs">
                              <span className="font-semibold text-[var(--text-secondary)]">
                                {sets * activeDuration.durationDays} bowls ·{" "}
                                {activeDuration.durationDays} days
                              </span>
                              <span className="font-display text-sm font-extrabold text-[var(--accent-primary)]">
                                {formatPrice(lineTotalCents)}
                              </span>
                            </div>

                            {/* Only shown AFTER this plan pack is selected */}
                            <div className="space-y-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/65 p-3">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                                Select Which Bowl
                              </p>
                              {Array.from({ length: sets }, (_, setIdx) => {
                                const chosenBowl =
                                  selectedBowlsByPack[pack.id]?.[setIdx] ?? "";
                                return (
                                  <div
                                    key={`${pack.id}-set-${setIdx}`}
                                    className="space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between text-[11px]">
                                      <span className="font-bold text-[var(--text-primary)]">
                                        {sets > 1
                                          ? `Set ${setIdx + 1}`
                                          : "Bowl choice"}
                                      </span>
                                      <span
                                        className={
                                          chosenBowl
                                            ? "font-semibold text-[var(--accent-primary)]"
                                            : "font-semibold text-[var(--accent-warm)]"
                                        }
                                      >
                                        {chosenBowl || "Please select a bowl"}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {pack.varieties.map((variety) => {
                                        const picked = chosenBowl === variety;
                                        return (
                                          <button
                                            key={variety}
                                            type="button"
                                            aria-pressed={picked}
                                            onClick={() =>
                                              selectBowlForSet(
                                                pack.id,
                                                setIdx,
                                                variety,
                                              )
                                            }
                                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors duration-100 ${
                                              picked
                                                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                                            }`}
                                          >
                                            {variety}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Customise Your Subscription WhatsApp Banner */}
            <section
              aria-label="Customise your subscription on WhatsApp"
              className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#25D366]/45 bg-[#25D366]/10 p-5 sm:flex-row sm:items-center sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-[#05180c]">
                  <WhatsAppIcon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                    Want to customise your subscription?
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                    Need custom bowl combos, alternate days, gym macros, or group
                    plans? Chat directly with us on WhatsApp ({WHATSAPP_NUMBER}).
                  </p>
                </div>
              </div>
              <a
                href={WHATSAPP_CUSTOMISE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-xs font-extrabold text-[#05180c] shadow-[0_8px_22px_rgba(37,211,102,0.35)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] sm:text-sm"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Click Here · Contact on WhatsApp</span>
              </a>
            </section>

            {/* Subscription Benefits Strip (Matching Image) */}
            <section
              aria-label="Subscription benefits"
              className="glass-panel rounded-3xl border border-[var(--border-subtle)] p-5 sm:p-6"
            >
              <p className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
                Subscription Benefits
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {SUBSCRIPTION_BENEFITS.map((benefit, idx) => {
                  const Icon = BENEFIT_ICONS[idx] ?? Sparkles;
                  return (
                    <div
                      key={benefit}
                      className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                        {benefit}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Step 2 & 3: Live Summary + Schedule & Address Checkout */}
            <section className="grid gap-6 lg:grid-cols-12">
              {/* Left: Start Date, Delivery Window, Note, Address */}
              <div className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-primary)]">
                    Step 02 · Delivery Schedule &amp; Location
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-extrabold text-[var(--text-primary)]">
                    Confirm where &amp; when to start
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor={`${idPrefix}-start-date`}
                      className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
                    >
                      Start Date
                    </label>
                    <input
                      id={`${idPrefix}-start-date`}
                      type="date"
                      min={minStartDate}
                      max={maxStartDate}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold text-[var(--text-primary)]"
                    />
                  </div>

                  <div>
                    <p className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Choose Daily Delivery Slot
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="Daily delivery slot"
                      className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                    >
                      {DELIVERY_WINDOW_OPTIONS.map((slot) => {
                        const active = deliveryWindow === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setDeliveryWindow(slot.id)}
                            className={`flex cursor-pointer flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-colors duration-100 ${
                              active
                                ? "lime-glow border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{slot.shortLabel}</span>
                            </span>
                            <span
                              className={`mt-0.5 text-xs font-semibold ${
                                active
                                  ? "text-[var(--accent-ink)]"
                                  : "text-[var(--text-secondary)]"
                              }`}
                            >
                              {slot.timeRange}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Your order will be delivered within 30 minutes of your
                        selected delivery time.
                      </span>
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`${idPrefix}-note`}
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Preference / Spice Note (Optional)
                  </label>
                  <input
                    id={`${idPrefix}-note`}
                    type="text"
                    maxLength={300}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="e.g., Less spicy, no onion, rotate Paneer & Veg..."
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                {/* Auth / Saved Addresses */}
                <div className="border-t border-[var(--border-subtle)] pt-4">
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
                        <span>Sign in to start your meal subscription</span>
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Use your mobile number and password so our kitchen can
                        deliver to your saved address and keep you updated.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href="/login"
                          className="lime-glow inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)]"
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
                          <span>Delivery Address</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setAddingAddress((prev) => !prev)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {addingAddress
                              ? "Choose Saved Address"
                              : "Add New Address"}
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
                          No saved addresses yet. Click &ldquo;Add New
                          Address&rdquo; above to save your delivery location.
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
                                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)]"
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
              </div>

              {/* Right: Futuristic Plan Checkout Summary */}
              <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-elevated)] sm:p-6 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-primary)]">
                        Step 03 · Summary
                      </p>
                      <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
                        {activeDuration.label}
                      </h2>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                      <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>

                  {summary.selectedPacks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center text-xs text-[var(--text-muted)]">
                      Select one or more meal packs above to build your custom
                      daily subscription.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {summary.selectedPacks.map((item) => {
                        const chosenList = (
                          selectedBowlsByPack[item.packId] ?? []
                        ).slice(0, item.setsPerDay);
                        const hasMissing = chosenList.some((b) => !b);
                        return (
                          <div
                            key={item.packId}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold text-[var(--text-primary)]">
                                {item.shortLabel}
                              </p>
                              <p className="text-[var(--text-muted)]">
                                {item.setsPerDay}{" "}
                                {item.setsPerDay === 1 ? "set" : "sets"}/day ×{" "}
                                {formatPrice(item.unitPriceCents)}
                              </p>
                              <p
                                className={`mt-0.5 text-[11px] font-semibold ${
                                  hasMissing
                                    ? "text-[var(--accent-warm)]"
                                    : "text-[var(--accent-primary)]"
                                }`}
                              >
                                {hasMissing
                                  ? "Please select a bowl on the card above"
                                  : chosenList.join(" · ")}
                              </p>
                            </div>
                            <span className="shrink-0 font-display text-sm font-extrabold text-[var(--accent-primary)]">
                              {formatPrice(item.lineTotalCents)}
                            </span>
                          </div>
                        );
                      })}

                      <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Daily sets delivered</span>
                          <span className="font-bold text-[var(--text-primary)]">
                            {summary.totalSetsPerDay}{" "}
                            {summary.totalSetsPerDay === 1 ? "set" : "sets"}/day
                          </span>
                        </div>
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Total bowls ({summary.durationDays} days)</span>
                          <span className="font-bold text-[var(--text-primary)]">
                            {summary.totalBowlsCount} bowls
                          </span>
                        </div>
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Delivery charges</span>
                          <span className="font-bold text-[var(--accent-primary)]">
                            FREE
                          </span>
                        </div>
                        {planType === "monthly" &&
                          summary.monthlySavingsCents > 0 && (
                            <div className="flex justify-between text-[var(--accent-primary)]">
                              <span>Monthly savings vs 4× weekly</span>
                              <span className="font-extrabold">
                                −{formatPrice(summary.monthlySavingsCents)}
                              </span>
                            </div>
                          )}
                      </div>

                      <div className="flex items-baseline justify-between rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] px-4 py-3">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                          Total Plan
                        </span>
                        <span className="font-display text-3xl font-extrabold text-[var(--accent-primary)]">
                          {formatPrice(summary.totalCents)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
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
                    disabled={
                      !user || summary.selectedPacks.length === 0 || submitting
                    }
                    className="w-full"
                  >
                    {submitting
                      ? "Submitting Subscription..."
                      : summary.selectedPacks.length === 0
                        ? "Select Packs Above to Start"
                        : `Start ${activeDuration.shortLabel} Plan · ${formatPrice(summary.totalCents)}`}
                  </Button>

                  <p className="inline-flex w-full items-center justify-center gap-1.5 text-center text-[11px] font-medium text-[var(--text-muted)]">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <span>
                      Pay after kitchen approval · Pause or resume anytime
                    </span>
                  </p>
                </div>
              </div>
            </section>
          </form>

          {/* My Active / Pending Subscriptions Live Tracker */}
          <section aria-labelledby="my-subs-heading" className="space-y-4">
            <div>
              <h2
                id="my-subs-heading"
                className="font-display text-2xl font-extrabold text-[var(--text-primary)]"
              >
                My Subscriptions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Live status updates from the kitchen. Active plans can be paused
                or resumed anytime.
              </p>
            </div>

            {subsLoading ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-muted)]">
                Loading your subscriptions...
              </div>
            ) : !user ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
                Sign in above to view your active or pending meal subscriptions.
              </div>
            ) : subscriptions.length === 0 ? (
              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 text-center text-sm text-[var(--text-secondary)]">
                No meal subscriptions yet. Select your packs above to start your
                health journey today!
              </div>
            ) : (
              <div className="space-y-3">
                {subscriptions.map((sub) => {
                  const meta = SUB_STATUS_META[sub.status];
                  const canPauseResume =
                    sub.status === "active" || sub.status === "paused";
                  const isToggling = togglingSubId === sub.id;

                  return (
                    <article
                      key={sub.id}
                      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                              {sub.subscriptionCode}
                            </span>
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                            <Badge tone="neutral">
                              {sub.totalSetsPerDay}{" "}
                              {sub.totalSetsPerDay === 1 ? "set" : "sets"}/day
                            </Badge>
                          </div>
                          <h3 className="mt-1.5 font-display text-lg font-extrabold text-[var(--text-primary)]">
                            {sub.planLabel}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {meta.hint}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-display text-2xl font-extrabold text-[var(--accent-primary)]">
                            {formatPrice(sub.totalCents)}
                          </p>
                          <p className="text-[11px] font-medium text-[var(--text-muted)]">
                            {sub.totalBowlsCount} bowls · {sub.durationDays}{" "}
                            days · Free delivery
                          </p>
                        </div>
                      </div>

                      {sub.packs.length > 0 && (
                        <div className="mt-3 grid gap-2 sm:grid-cols-3">
                          {sub.packs.map((pack) => (
                            <div
                              key={pack.packId}
                              className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-accent-soft)]/50 px-3.5 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-bold text-[var(--text-primary)]">
                                  {pack.shortLabel}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {pack.setsPerDay}{" "}
                                  {pack.setsPerDay === 1 ? "set" : "sets"}/day
                                </p>
                                {pack.selectedBowls &&
                                  pack.selectedBowls.length > 0 && (
                                    <p className="mt-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                                      {pack.selectedBowls.join(" · ")}
                                    </p>
                                  )}
                              </div>
                              <span className="shrink-0 font-bold text-[var(--accent-primary)]">
                                {formatPrice(pack.lineTotalCents)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-elevated)]/65 p-3.5 text-xs">
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            Starts {sub.startDate} · {sub.deliverySlot}
                          </p>
                          <p className="mt-0.5 text-[var(--text-secondary)]">
                            {sub.deliveryAddress.label} —{" "}
                            {formatAddressOneLine(sub.deliveryAddress)}
                          </p>
                        </div>

                        {canPauseResume && (
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => void handleTogglePauseResume(sub)}
                            className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-extrabold transition-all disabled:opacity-50 ${
                              sub.status === "active"
                                ? "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                : "lime-glow border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                            }`}
                          >
                            {sub.status === "active" ? (
                              <>
                                <PauseCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {isToggling ? "Pausing..." : "Pause Plan"}
                                </span>
                              </>
                            ) : (
                              <>
                                <PlayCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {isToggling ? "Resuming..." : "Resume Plan"}
                                </span>
                              </>
                            )}
                          </button>
                        )}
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

      {/* Sticky mobile quick-summary pill */}
      {summary.selectedPacks.length > 0 && (
        <div className="fixed inset-x-3 bottom-[78px] z-30 md:hidden">
          <a
            href="#main-content"
            onClick={(e) => {
              e.preventDefault();
              document
                .getElementById(`${idPrefix}-start-date`)
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            className="lime-glow flex w-full items-center justify-between gap-3 rounded-2xl bg-[var(--accent-primary)] px-4 py-3 text-[var(--accent-ink)]"
          >
            <span className="text-xs font-extrabold">
              {summary.totalSetsPerDay}{" "}
              {summary.totalSetsPerDay === 1 ? "set" : "sets"}/day ·{" "}
              {summary.totalBowlsCount} bowls
            </span>
            <span className="text-sm font-extrabold">
              {formatPrice(summary.totalCents)} →
            </span>
          </a>
        </div>
      )}

      <FloatingSocialDock hideOnMobile={summary.selectedPacks.length > 0} />

      <MobileTabBar />
    </div>
  );
}
