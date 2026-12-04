import type { MenuItem } from "@/types/domain";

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
  let code = "NB-SUB-";
  for (let i = 0; i < 5; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)] ?? "X";
  }
  return code;
}

export function computeWeeklyScheduleTotalCents(
  schedule: readonly {
    skipped: boolean;
    bowlCount: number;
    unitPriceCents: number;
  }[],
  discountPercent: number,
): {
  regularTotalCents: number;
  discountedTotalCents: number;
  savingsCents: number;
  activeDaysCount: number;
  skippedDaysCount: number;
  totalBowlsCount: number;
} {
  let regularTotalCents = 0;
  let activeDaysCount = 0;
  let skippedDaysCount = 0;
  let totalBowlsCount = 0;

  for (const day of schedule) {
    if (day.skipped) {
      skippedDaysCount += 1;
    } else {
      activeDaysCount += 1;
      totalBowlsCount += day.bowlCount;
      regularTotalCents += day.unitPriceCents;
    }
  }

  const discountedTotalCents =
    regularTotalCents > 0
      ? Math.max(
          100,
          Math.round((regularTotalCents * (100 - discountPercent)) / 100),
        )
      : 0;
  const savingsCents = Math.max(0, regularTotalCents - discountedTotalCents);

  return {
    regularTotalCents,
    discountedTotalCents,
    savingsCents,
    activeDaysCount,
    skippedDaysCount,
    totalBowlsCount,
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

