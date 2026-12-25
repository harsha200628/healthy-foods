import { formatAddressOneLine } from "@/lib/addresses";
import { formatPrice } from "@/lib/format";
import type { SavedAddress, SubscriptionPackSelection } from "@/types/domain";

const OWNER_EMAIL = "gcreddyprofessional@gmail.com";
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${OWNER_EMAIL}`;

interface OrderAlertPayload {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  pickupWindow: string;
  items: readonly {
    title: string;
    quantity: number;
    lineTotalCents: number;
  }[];
  totalCents: number;
  deliveryAddress: Omit<SavedAddress, "id" | "isDefault">;
}

interface SubscriptionAlertPayload {
  subscriptionCode: string;
  customerName: string;
  customerPhone: string;
  planLabel: string;
  durationDays: number;
  startDate: string;
  deliverySlot: string;
  packs: readonly SubscriptionPackSelection[];
  totalSetsPerDay: number;
  totalBowlsCount: number;
  totalCents: number;
  customerNote: string;
  deliveryAddress: Omit<SavedAddress, "id" | "isDefault">;
}

async function postToOwnerEmail(body: Record<string, string>): Promise<void> {
  try {
    await fetch(FORMSUBMIT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...body,
        _captcha: "false",
        _template: "table",
      }),
    });
  } catch (err) {
    // Non-blocking: order/subscription is already safely saved in Firestore.
    console.warn("Owner email notification failed:", err);
  }
}

export function notifyOwnerNewOrder(payload: OrderAlertPayload): void {
  const itemsText = payload.items
    .map(
      (item) =>
        `${item.quantity}× ${item.title} (${formatPrice(item.lineTotalCents)})`,
    )
    .join(" | ");

  void postToOwnerEmail({
    _subject: `New HOB Order #${payload.orderCode} · ${formatPrice(payload.totalCents)}`,
    Type: "Single Bowl Order",
    "Order Code": payload.orderCode,
    Customer: payload.customerName,
    Phone: payload.customerPhone,
    "Delivery Slot": payload.pickupWindow,
    Items: itemsText,
    "Order Total": formatPrice(payload.totalCents),
    Address: `${payload.deliveryAddress.label} — ${formatAddressOneLine(payload.deliveryAddress)}`,
    "Delivery Notes": payload.deliveryAddress.deliveryNotes || "None",
    "Google Maps Pin": payload.deliveryAddress.mapsUrl || "Not provided",
    "Owner Portal": "https://houseofbowls.netlify.app/owner/",
  });
}

export function notifyOwnerNewSubscription(
  payload: SubscriptionAlertPayload,
): void {
  const packsText = payload.packs
    .map((p) => {
      const bowls =
        p.selectedBowls && p.selectedBowls.length > 0
          ? ` [${p.selectedBowls.join(", ")}]`
          : "";
      return `${p.shortLabel}: ${p.setsPerDay} ${p.setsPerDay === 1 ? "set" : "sets"}/day${bowls} (${formatPrice(p.lineTotalCents)})`;
    })
    .join(" | ");

  void postToOwnerEmail({
    _subject: `New HOB Subscription #${payload.subscriptionCode} · ${formatPrice(payload.totalCents)}`,
    Type: "Meal Pack Subscription",
    "Subscription Code": payload.subscriptionCode,
    Customer: payload.customerName,
    Phone: payload.customerPhone,
    Plan: `${payload.planLabel} (${payload.durationDays} days)`,
    "Start Date": payload.startDate,
    "Delivery Slot": payload.deliverySlot,
    "Packs & Bowls": packsText,
    "Daily Sets / Total Bowls": `${payload.totalSetsPerDay} sets/day · ${payload.totalBowlsCount} bowls total`,
    "Plan Total": formatPrice(payload.totalCents),
    Address: `${payload.deliveryAddress.label} — ${formatAddressOneLine(payload.deliveryAddress)}`,
    "Preference / Spice Note": payload.customerNote || "None",
    "Google Maps Pin": payload.deliveryAddress.mapsUrl || "Not provided",
    "Owner Portal": "https://houseofbowls.netlify.app/owner/subscriptions/",
  });
}
