import { StorefrontClient } from "@/components/storefront/StorefrontClient";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FoodEstablishment",
    name: "House Of Bowls",
    description:
      "House Of Bowls (HOB) — small-batch kitchen crafting fresh, wholesome bowls daily.",
    servesCuisine: "Healthy Salads",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontClient />
    </>
  );
}
