import {
  SUBSCRIPTION_DURATIONS,
  SUBSCRIPTION_PACKS,
  type MenuItem,
  type SubscriptionPackDefinition,
  type SubscriptionPackId,
  type SubscriptionPackSelection,
  type SubscriptionPlanType,
} from "@/types/domain";

export function formatPrice(paise: number): string {
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function countCartItems(quantities: Record<string, number>): number {
  return Object.values(quantities).reduce((sum, q) => sum + (q > 0 ? q : 0), 0);
}

export function computeCartSummary(
  menu: readonly MenuItem[],
  quantities: Record<string, number>,
): {
  lines: {
    item: MenuItem;
    quantity: number;
    lineTotalCents: number;
  }[];
  totalCents: number;
} {
  const lines: {
    item: MenuItem;
    quantity: number;
    lineTotalCents: number;
  }[] = [];
  let totalCents = 0;

  for (const item of menu) {
    const qty = quantities[item.id] ?? 0;
    if (qty > 0 && item.isAvailable) {
      const lineTotalCents = item.priceCents * qty;
      lines.push({ item, quantity: qty, lineTotalCents });
      totalCents += lineTotalCents;
    }
  }

  return { lines, totalCents };
}

export function generateOrderCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "HF-";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)] ?? "X";
  }
  return code;
}

export function generateSubscriptionCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "HOB-SUB-";
  for (let i = 0; i < 5; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)] ?? "X";
  }
  return code;
}

export function computeSubscriptionPacksSummary(
  planType: SubscriptionPlanType,
  setsByPack: Record<SubscriptionPackId, number>,
  packs: readonly SubscriptionPackDefinition[] = SUBSCRIPTION_PACKS,
): {
  selectedPacks: SubscriptionPackSelection[];
  durationDays: 6 | 24;
  totalSetsPerDay: number;
  totalBowlsCount: number;
  totalCents: number;
  monthlySavingsCents: number;
} {
  const durationDays = SUBSCRIPTION_DURATIONS[planType].durationDays;
  const selectedPacks: SubscriptionPackSelection[] = [];
  let totalSetsPerDay = 0;
  let totalCents = 0;
  let monthlySavingsCents = 0;

  for (const pack of packs) {
    const sets = Math.max(0, Math.floor(setsByPack[pack.id] ?? 0));
    if (sets <= 0) continue;
    const unitPriceCents =
      planType === "weekly" ? pack.weeklyPriceCents : pack.monthlyPriceCents;
    const lineTotalCents = unitPriceCents * sets;
    selectedPacks.push({
      packId: pack.id,
      packTitle: pack.title,
      shortLabel: pack.shortLabel,
      setsPerDay: sets,
      unitPriceCents,
      lineTotalCents,
    });
    totalSetsPerDay += sets;
    totalCents += lineTotalCents;
    monthlySavingsCents +=
      Math.max(0, pack.weeklyPriceCents * 4 - pack.monthlyPriceCents) * sets;
  }

  return {
    selectedPacks,
    durationDays,
    totalSetsPerDay,
    totalBowlsCount: totalSetsPerDay * durationDays,
    totalCents,
    monthlySavingsCents,
  };
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Prepends Next.js `basePath` to root-relative static assets (e.g., `/images/...`)
 * while leaving external URLs and `data:` URIs untouched.
 */
export function resolveAssetUrl(src: string): string {
  if (
    !src ||
    src.startsWith("data:") ||
    src.startsWith("http://") ||
    src.startsWith("https://")
  ) {
    return src;
  }
  if (BASE_PATH && src.startsWith("/") && !src.startsWith(`${BASE_PATH}/`)) {
    return `${BASE_PATH}${src}`;
  }
  return src;
}

