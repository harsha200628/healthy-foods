import { OwnerGate } from "@/components/owner/OwnerGate";
import { SubscriptionsBoard } from "@/components/owner/SubscriptionsBoard";

export default function OwnerSubscriptionsPage() {
  return (
    <OwnerGate>
      <SubscriptionsBoard />
    </OwnerGate>
  );
}
