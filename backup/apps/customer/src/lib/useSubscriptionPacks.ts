"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { firestoreDb } from "@/lib/firebase";
import {
  applySubscriptionPricing,
  SUBSCRIPTION_PACKS,
  type SubscriptionPackDefinition,
} from "@/types/domain";

export function useSubscriptionPacks(): readonly SubscriptionPackDefinition[] {
  const [packs, setPacks] = useState<readonly SubscriptionPackDefinition[]>(
    SUBSCRIPTION_PACKS,
  );

  useEffect(() => {
    const unsub = onSnapshot(
      doc(firestoreDb, "storeSettings", "subscriptionPricing"),
      (snap) => {
        if (!snap.exists()) {
          setPacks(SUBSCRIPTION_PACKS);
          return;
        }
        const raw = snap.data();
        setPacks(
          applySubscriptionPricing({
            oatsWeeklyCents: Number(raw.oatsWeeklyCents),
            oatsMonthlyCents: Number(raw.oatsMonthlyCents),
            vegEggWeeklyCents: Number(raw.vegEggWeeklyCents),
            vegEggMonthlyCents: Number(raw.vegEggMonthlyCents),
            paneerChickenWeeklyCents: Number(raw.paneerChickenWeeklyCents),
            paneerChickenMonthlyCents: Number(raw.paneerChickenMonthlyCents),
          }),
        );
      },
      () => {
        setPacks(SUBSCRIPTION_PACKS);
      },
    );
    return () => unsub();
  }, []);

  return packs;
}
