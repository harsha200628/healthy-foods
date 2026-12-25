"use client";

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  CalendarCheck2,
  Check,
  CheckCheck,
  ExternalLink,
  MapPin,
  PauseCircle,
  Phone,
  PlayCircle,
  XCircle,
} from "lucide-react";
import { firestoreDb, formatPrice } from "@/lib/firebase";
import { SubscriptionPricingEditor } from "@/components/owner/SubscriptionPricingEditor";
import type {
  SubscriptionPackId,
  SubscriptionPackSelection,
  SubscriptionPlanType,
  SubscriptionRecord,
  SubscriptionStatus,
} from "@/types/owner";

type FilterTab = "all" | SubscriptionStatus;

const SUB_STATUS_BADGE: Record<
  SubscriptionStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: "Pending Approval",
    classes:
      "bg-[var(--accent-warm-soft)] text-[var(--accent-warm)] border-[var(--accent-warm)]/30",
  },
  active: {
    label: "Active Plan",
    classes:
      "bg-[var(--bg-accent-soft)] text-[var(--accent-primary)] border-[var(--border-strong)]",
  },
  paused: {
    label: "Paused",
    classes:
      "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  },
  declined: {
    label: "Declined",
    classes:
      "bg-[var(--danger)]/14 text-[var(--danger)] border-[var(--danger)]/35",
  },
  completed: {
    label: "Completed",
    classes:
      "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
  },
};

export function SubscriptionsBoard() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [notesBySub, setNotesBySub] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(firestoreDb, "subscriptions"),
      orderBy("createdAt", "desc"),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: SubscriptionRecord[] = snap.docs.map((d) => {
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
              raw.planLabel ??
                (pType === "weekly" ? "6 Days (Weekly)" : "24 Days (Monthly)"),
            ),
            durationDays: Number(
              raw.durationDays ?? (pType === "weekly" ? 6 : 24),
            ),
            packs: cleanPacks,
            totalSetsPerDay: Number(raw.totalSetsPerDay ?? 0),
            totalBowlsCount: Number(raw.totalBowlsCount ?? 0),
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
        setSubscriptions(next);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );

    return () => unsub();
  }, []);

  const counts = useMemo(() => {
    const map: Record<FilterTab, number> = {
      all: subscriptions.length,
      pending: 0,
      active: 0,
      paused: 0,
      declined: 0,
      completed: 0,
    };
    for (const s of subscriptions) {
      map[s.status] += 1;
    }
    return map;
  }, [subscriptions]);

  const dailyPrepTotals = useMemo(() => {
    const totals: Record<string, number> = {
      "Oats, Sprouts & Fruit": 0,
      "Veg & Egg Bowl": 0,
      "Paneer & Chicken Bowl": 0,
    };
    for (const sub of subscriptions) {
      if (sub.status !== "active") continue;
      for (const p of sub.packs) {
        totals[p.shortLabel] = (totals[p.shortLabel] ?? 0) + p.setsPerDay;
      }
    }
    return totals;
  }, [subscriptions]);

  const filteredSubs =
    activeTab === "all"
      ? subscriptions
      : subscriptions.filter((s) => s.status === activeTab);

  async function updateSubscriptionStatus(
    sub: SubscriptionRecord,
    nextStatus: SubscriptionStatus,
  ) {
    setActionError(null);
    setUpdatingId(sub.id);
    try {
      const note = (notesBySub[sub.id] ?? sub.ownerNote ?? "").trim();
      await updateDoc(doc(firestoreDb, "subscriptions", sub.id), {
        status: nextStatus,
        ownerNote: note,
        updatedAt: serverTimestamp(),
      });
    } catch {
      setActionError("Could not update subscription status. Please retry.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)]">
          Meal Pack Subscriptions
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Edit live subscription pack prices, review 6-Day Weekly and 24-Day
          Monthly subscriptions, track daily morning prep counts, and approve,
          pause, or complete plans.
        </p>
      </div>

      {/* Live Subscription Pricing Editor */}
      <SubscriptionPricingEditor />

      {/* Active subscribers daily prep count summary */}
      {counts.active > 0 && (
        <div className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] p-5">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>
              Daily Morning Prep · {counts.active} Active{" "}
              {counts.active === 1 ? "Plan" : "Plans"}
            </span>
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {Object.entries(dailyPrepTotals).map(([label, qty]) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs"
              >
                <span className="font-bold text-[var(--text-primary)]">
                  {label}
                </span>
                <span className="font-display text-base font-extrabold text-[var(--accent-primary)]">
                  {qty} {qty === 1 ? "set" : "sets"}/day
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          ["all", "pending", "active", "paused", "declined", "completed"] as const
        ).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`min-h-10 cursor-pointer rounded-full border px-4 text-xs font-semibold capitalize transition-colors ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          );
        })}
      </div>

      {actionError && (
        <p
          role="alert"
          className="rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger)]/12 px-4 py-3 text-sm font-medium text-[var(--danger)]"
        >
          {actionError}
        </p>
      )}

      {loading ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-sm text-[var(--text-muted)]">
          Loading subscription applications...
        </div>
      ) : filteredSubs.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
          No {activeTab === "all" ? "" : activeTab} subscriptions right now.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubs.map((sub) => {
            const badge = SUB_STATUS_BADGE[sub.status];
            const isUpdating = updatingId === sub.id;
            const addr = sub.deliveryAddress;

            return (
              <article
                key={sub.id}
                className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                        {sub.subscriptionCode}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                      <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                        {sub.planLabel} · {sub.totalSetsPerDay}{" "}
                        {sub.totalSetsPerDay === 1 ? "set" : "sets"}/day
                      </span>
                    </div>

                    <p className="mt-2 text-base font-semibold text-[var(--text-primary)]">
                      {sub.customerName}{" "}
                      <a
                        href={`tel:${sub.customerPhone}`}
                        className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)] underline"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {sub.customerPhone}
                      </a>
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Applied{" "}
                      {new Date(sub.createdAtMs).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      · Starts {sub.startDate} · {sub.deliverySlot}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-display text-2xl font-extrabold text-[var(--accent-primary)]">
                      {formatPrice(sub.totalCents)}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      {sub.totalBowlsCount} bowls · {sub.durationDays} days ·
                      Free delivery
                    </p>
                  </div>
                </div>

                {/* Selected Packs & Delivery Address */}
                <div className="mt-4 grid gap-4 lg:grid-cols-12">
                  <div className="rounded-2xl bg-[var(--bg-elevated)]/65 p-4 lg:col-span-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Selected Packs &amp; Daily Sets
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {sub.packs.map((pack) => (
                        <div
                          key={pack.packId}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[var(--text-primary)]">
                              {pack.shortLabel}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {pack.selectedBowls && pack.selectedBowls.length > 0
                                ? pack.selectedBowls.join(" · ")
                                : pack.packTitle}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-extrabold text-[var(--accent-primary)]">
                              {pack.setsPerDay}{" "}
                              {pack.setsPerDay === 1 ? "set" : "sets"}/day
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {formatPrice(pack.lineTotalCents)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    {sub.customerNote && (
                      <p className="mt-2.5 rounded-xl bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-secondary)]">
                        <strong>Customer Note:</strong> {sub.customerNote}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:col-span-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        <MapPin
                          className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                          aria-hidden="true"
                        />
                        <span>Delivery Location — {addr.label}</span>
                      </p>

                      {addr.mapsUrl && (
                        <a
                          href={addr.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          <span>Open Delivery Pin</span>
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>

                    <div className="mt-2 space-y-1 text-sm text-[var(--text-secondary)]">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {addr.recipientName} · {addr.phone}
                      </p>
                      <p>
                        {addr.addressLine1}
                        {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                      </p>
                      <p>
                        {addr.landmark ? `Landmark: ${addr.landmark} · ` : ""}
                        {addr.city}, {addr.postalCode}
                      </p>
                      {addr.deliveryNotes && (
                        <p className="text-xs text-[var(--text-muted)]">
                          Instructions: {addr.deliveryNotes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Owner Action Controls */}
                <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <input
                    type="text"
                    placeholder="Kitchen note for subscriber (e.g., Approved! Starts tomorrow 7 AM)"
                    value={notesBySub[sub.id] ?? sub.ownerNote}
                    onChange={(e) =>
                      setNotesBySub((prev) => ({
                        ...prev,
                        [sub.id]: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-primary)] sm:max-w-md"
                  />

                  <div className="flex flex-wrap gap-2">
                    {sub.status === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            void updateSubscriptionStatus(sub, "active")
                          }
                          className="lime-glow inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Accept Subscription</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            void updateSubscriptionStatus(sub, "declined")
                          }
                          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--danger)]/35 bg-[var(--danger)]/12 px-4 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger)]/20 disabled:opacity-50"
                        >
                          <XCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Decline</span>
                        </button>
                      </>
                    )}

                    {sub.status === "active" && (
                      <>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            void updateSubscriptionStatus(sub, "paused")
                          }
                          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                        >
                          <PauseCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Pause</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            void updateSubscriptionStatus(sub, "completed")
                          }
                          className="lime-glow inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                        >
                          <CheckCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Mark Completed</span>
                        </button>
                      </>
                    )}

                    {sub.status === "paused" && (
                      <>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            void updateSubscriptionStatus(sub, "active")
                          }
                          className="lime-glow inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                        >
                          <PlayCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Resume Active</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            void updateSubscriptionStatus(sub, "completed")
                          }
                          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                        >
                          <CheckCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Mark Completed</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
