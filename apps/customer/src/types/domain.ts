import { z } from "zod";

export type OrderStatus = "pending" | "accepted" | "declined" | "delivered";

export type SubscriptionPlanType = "weekly" | "monthly";
export type SubscriptionPackId =
  | "oats-sprouts-fruit"
  | "veg-bowl"
  | "non-veg-bowl";
export type SubscriptionStatus =
  | "pending"
  | "active"
  | "paused"
  | "declined"
  | "completed";

export const SUBSCRIPTION_MAX_SETS_PER_PACK = 10;

export interface SubscriptionDurationConfig {
  readonly id: SubscriptionPlanType;
  readonly label: string;
  readonly shortLabel: string;
  readonly durationDays: 6 | 24;
  readonly cadenceLabel: string;
  readonly badge?: string;
}

export const SUBSCRIPTION_DURATIONS: Record<
  SubscriptionPlanType,
  SubscriptionDurationConfig
> = {
  weekly: {
    id: "weekly",
    label: "6 Days (Weekly)",
    shortLabel: "Weekly · 6 Days",
    durationDays: 6,
    cadenceLabel: "6 morning deliveries",
  },
  monthly: {
    id: "monthly",
    label: "24 Days (Monthly)",
    shortLabel: "Monthly · 24 Days",
    durationDays: 24,
    cadenceLabel: "24 morning deliveries",
    badge: "Best Value",
  },
};

export interface SubscriptionPackDefinition {
  readonly id: SubscriptionPackId;
  readonly shortLabel: string;
  readonly title: string;
  readonly description: string;
  readonly varieties: readonly string[];
  readonly weeklyPriceCents: number;
  readonly monthlyPriceCents: number;
  readonly approxPerBowlInr: number;
  readonly featured?: boolean;
  readonly accent: "sage" | "emerald" | "terracotta";
  readonly images: readonly string[];
}

export const SUBSCRIPTION_PACKS: readonly SubscriptionPackDefinition[] = [
  {
    id: "oats-sprouts-fruit",
    shortLabel: "Oats, Sprouts & Fruit",
    title: "Oats, Sprouts & Fruit Bowl",
    description: "Power-packed breakfast & morning fuel",
    varieties: ["Oats Bowl", "Sprouts Bowl", "Fruit Bowl"],
    weeklyPriceCents: 46900,
    monthlyPriceCents: 177600,
    approxPerBowlInr: 74,
    accent: "sage",
    images: [
      "/images/bowl-oats.jpg",
      "/images/bowl-sprouts.jpg",
      "/images/bowl-fruits.jpg",
    ],
  },
  {
    id: "veg-bowl",
    shortLabel: "Veg & Egg Bowl",
    title: "Veg Salad Bowl · Egg Salad Bowl",
    description: "Nutritious, high-protein veg & egg bowls",
    varieties: ["Veg Salad Bowl", "Egg Salad Bowl"],
    weeklyPriceCents: 71900,
    monthlyPriceCents: 261900,
    approxPerBowlInr: 109,
    accent: "emerald",
    images: ["/images/bowl-egg.jpg", "/images/bowl-veggies.jpg"],
  },
  {
    id: "non-veg-bowl",
    shortLabel: "Paneer & Chicken Bowl",
    title: "Paneer Salad Bowl · Chicken Salad Bowl",
    description: "High-protein paneer & lean chicken bowls with fresh greens",
    varieties: ["Paneer Salad Bowl", "Chicken Salad Bowl"],
    weeklyPriceCents: 109900,
    monthlyPriceCents: 417600,
    approxPerBowlInr: 174,
    accent: "terracotta",
    images: ["/images/bowl-chicken.jpg", "/images/bowl-paneer.jpg"],
  },
] as const;

export interface SubscriptionPricingDoc {
  readonly oatsWeeklyCents: number;
  readonly oatsMonthlyCents: number;
  readonly vegEggWeeklyCents: number;
  readonly vegEggMonthlyCents: number;
  readonly paneerChickenWeeklyCents: number;
  readonly paneerChickenMonthlyCents: number;
}

export const DEFAULT_SUBSCRIPTION_PRICING: SubscriptionPricingDoc = {
  oatsWeeklyCents: 46900,
  oatsMonthlyCents: 177600,
  vegEggWeeklyCents: 71900,
  vegEggMonthlyCents: 261900,
  paneerChickenWeeklyCents: 109900,
  paneerChickenMonthlyCents: 417600,
};

export function applySubscriptionPricing(
  pricing?: Partial<SubscriptionPricingDoc> | null,
): readonly SubscriptionPackDefinition[] {
  const safe = (val: unknown, fallback: number) =>
    typeof val === "number" && Number.isFinite(val) && val >= 100 && val <= 5000000
      ? Math.round(val)
      : fallback;

  const p: SubscriptionPricingDoc = {
    oatsWeeklyCents: safe(
      pricing?.oatsWeeklyCents,
      DEFAULT_SUBSCRIPTION_PRICING.oatsWeeklyCents,
    ),
    oatsMonthlyCents: safe(
      pricing?.oatsMonthlyCents,
      DEFAULT_SUBSCRIPTION_PRICING.oatsMonthlyCents,
    ),
    vegEggWeeklyCents: safe(
      pricing?.vegEggWeeklyCents,
      DEFAULT_SUBSCRIPTION_PRICING.vegEggWeeklyCents,
    ),
    vegEggMonthlyCents: safe(
      pricing?.vegEggMonthlyCents,
      DEFAULT_SUBSCRIPTION_PRICING.vegEggMonthlyCents,
    ),
    paneerChickenWeeklyCents: safe(
      pricing?.paneerChickenWeeklyCents,
      DEFAULT_SUBSCRIPTION_PRICING.paneerChickenWeeklyCents,
    ),
    paneerChickenMonthlyCents: safe(
      pricing?.paneerChickenMonthlyCents,
      DEFAULT_SUBSCRIPTION_PRICING.paneerChickenMonthlyCents,
    ),
  };

  return SUBSCRIPTION_PACKS.map((pack) => {
    const weeklyPriceCents =
      pack.id === "oats-sprouts-fruit"
        ? p.oatsWeeklyCents
        : pack.id === "veg-bowl"
          ? p.vegEggWeeklyCents
          : p.paneerChickenWeeklyCents;
    const monthlyPriceCents =
      pack.id === "oats-sprouts-fruit"
        ? p.oatsMonthlyCents
        : pack.id === "veg-bowl"
          ? p.vegEggMonthlyCents
          : p.paneerChickenMonthlyCents;
    return {
      ...pack,
      weeklyPriceCents,
      monthlyPriceCents,
      approxPerBowlInr: Math.round(monthlyPriceCents / 100 / 24),
    };
  });
}

export const SUBSCRIPTION_BENEFITS = [
  "Delivered Fresh Daily",
  "Flexible Pause & Resume",
  "No Delivery Charges",
  "100% Wholesome Ingredients",
] as const;

export interface SubscriptionPackSelection {
  readonly packId: SubscriptionPackId;
  readonly packTitle: string;
  readonly shortLabel: string;
  readonly setsPerDay: number;
  readonly selectedBowls?: readonly string[];
  readonly unitPriceCents: number;
  readonly lineTotalCents: number;
}

export interface SubscriptionRecord {
  readonly id: string;
  readonly subscriptionCode: string;
  readonly customerUid: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly planType: SubscriptionPlanType;
  readonly planLabel: string;
  readonly durationDays: number;
  readonly packs: readonly SubscriptionPackSelection[];
  readonly totalSetsPerDay: number;
  readonly totalBowlsCount: number;
  readonly totalCents: number;
  readonly startDate: string;
  readonly deliverySlot: string;
  readonly deliveryAddress: Omit<SavedAddress, "id" | "isDefault">;
  readonly customerNote: string;
  readonly status: SubscriptionStatus;
  readonly ownerNote: string;
  readonly createdAtMs: number;
}

export const DELIVERY_WINDOWS = ["morning-7-11", "evening-5-11"] as const;
export type DeliveryWindow = (typeof DELIVERY_WINDOWS)[number];

export const DELIVERY_WINDOW_LABELS: Record<DeliveryWindow, string> = {
  "morning-7-11": "Morning Delivery · 7:00 AM – 11:00 AM",
  "evening-5-11": "Evening Delivery · 5:00 PM – 11:00 PM",
};

export const DELIVERY_WINDOW_OPTIONS: readonly {
  readonly id: DeliveryWindow;
  readonly shortLabel: string;
  readonly timeRange: string;
}[] = [
  {
    id: "morning-7-11",
    shortLabel: "Morning",
    timeRange: "7:00 AM – 11:00 AM",
  },
  {
    id: "evening-5-11",
    shortLabel: "Evening",
    timeRange: "5:00 PM – 11:00 PM",
  },
] as const;

export interface MenuItem {
  readonly id: string;
  readonly itemNumber: string;
  readonly title: string;
  readonly tagline: string;
  readonly description: string;
  readonly ingredients: readonly string[];
  readonly dressing: string;
  readonly priceCents: number;
  readonly calories: number;
  readonly proteinGrams: number;
  readonly prepMinutes: number;
  readonly dietaryTags: readonly string[];
  readonly imageUrl: string;
  readonly isAvailable: boolean;
  readonly sortOrder: number;
}

export interface StoreSettings {
  readonly brandName: string;
  readonly tagline: string;
  readonly pickupLocation: string;
  readonly serviceHours: string;
  readonly contactEmail: string;
  readonly contactHandle: string;
  readonly isKitchenOpen: boolean;
}

export interface SavedAddress {
  readonly id: string;
  readonly label: string;
  readonly recipientName: string;
  readonly phone: string;
  readonly addressLine1: string;
  readonly addressLine2: string;
  readonly landmark: string;
  readonly city: string;
  readonly postalCode: string;
  readonly deliveryNotes: string;
  readonly mapsUrl: string;
  readonly isDefault: boolean;
}

export interface OrderLineItem {
  readonly itemId: string;
  readonly itemNumber: string;
  readonly title: string;
  readonly quantity: number;
  readonly unitPriceCents: number;
  readonly lineTotalCents: number;
}

export interface OrderRecord {
  readonly id: string;
  readonly orderCode: string;
  readonly customerUid: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly deliveryAddress: Omit<SavedAddress, "id" | "isDefault">;
  readonly pickupWindow: string;
  readonly items: readonly OrderLineItem[];
  readonly totalCents: number;
  readonly status: OrderStatus;
  readonly ownerNote: string;
  readonly createdAtMs: number;
}

export const AddressInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Address label is required (e.g., Home, Hostel).")
    .max(40, "Label must be 40 characters or fewer."),
  recipientName: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters.")
    .max(80, "Recipient name must be 80 characters or fewer."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid contact phone number.")
    .max(25, "Phone number is too long."),
  addressLine1: z
    .string()
    .trim()
    .min(4, "Please enter street, building, or room number.")
    .max(160, "Address line 1 must be 160 characters or fewer."),
  addressLine2: z.string().trim().max(160).optional().default(""),
  landmark: z.string().trim().max(120).optional().default(""),
  city: z
    .string()
    .trim()
    .min(2, "City is required.")
    .max(80, "City must be 80 characters or fewer."),
  postalCode: z
    .string()
    .trim()
    .min(2, "Postal / PIN code is required.")
    .max(20, "Postal code must be 20 characters or fewer."),
  deliveryNotes: z.string().trim().max(240).optional().default(""),
  mapsUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("http://"),
      "Map link must start with https:// or http://",
    )
    .optional()
    .default(""),
  isDefault: z.boolean().optional().default(true),
});

export const SignupFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Please enter your full name.")
      .max(80, "Name must be 80 characters or fewer."),
    countryCode: z.string().trim().min(2).max(6),
    mobileNumber: z
      .string()
      .trim()
      .regex(/^\d{7,15}$/, "Enter 7 to 15 digits without spaces."),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters.")
      .max(72, "Password must be 72 characters or fewer."),
    confirmPassword: z.string(),
    address: AddressInputSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const PasswordLoginSchema = z.object({
  countryCode: z.string().trim().min(2).max(6),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^\d{7,15}$/, "Enter your registered mobile digits."),
  password: z.string().min(6, "Enter your password (at least 6 characters)."),
});

export type AddressInput = z.infer<typeof AddressInputSchema>;
export type SignupFormInput = z.infer<typeof SignupFormSchema>;
export type PasswordLoginInput = z.infer<typeof PasswordLoginSchema>;
