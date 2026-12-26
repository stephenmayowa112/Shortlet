import type { PublicListing } from "@/lib/types";
import { formatNairaFromKobo } from "@/lib/domain/pricing";
import { getCanonicalAppUrl } from "@/lib/config/env";

const CANONICAL_URL = getCanonicalAppUrl();

/**
 * Generate Product schema for a listing
 */
export function generateProductSchema(listing: PublicListing) {
  const basisLabel =
    listing.category === "apartment"
      ? "per night"
      : listing.category === "car"
      ? "per day"
      : "per hour";

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.featureIds
      .slice(0, 5)
      .map((fid) => fid.replace(/_/g, " "))
      .join(", "),
    image: listing.watermarkedPhotos[0],
    brand: {
      "@type": "Organization",
      name: "Shortlet Connect",
    },
    offers: {
      "@type": "Offer",
      price: (listing.rateKobo / 100).toFixed(2),
      priceCurrency: "NGN",
      availability: "https://schema.org/InStock",
      priceValidUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      url: `${CANONICAL_URL}/listing/${listing.listingId}`,
    },
    aggregateRating:
      typeof listing.averageRating === "number" && listing.averageRating > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: listing.averageRating.toFixed(1),
            bestRating: "5",
            worstRating: "1",
          }
        : undefined,
    category: listing.category.charAt(0).toUpperCase() + listing.category.slice(1),
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Location",
        value: listing.area,
      },
      {
        "@type": "PropertyValue",
        name: "Pricing Basis",
        value: basisLabel,
      },
    ],
  };
}

/**
 * Generate BreadcrumbList schema
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Generate LocalBusiness schema for Shortlet Connect
 */
export function generateLocalBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Shortlet Connect",
    description:
      "Managed booking marketplace for verified shortlet apartments, chauffeur-driven cars, and lagoon boats in Lagos, Nigeria.",
    url: CANONICAL_URL,
    telephone: "+234-707-851-4349",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lagos",
      addressRegion: "Lagos State",
      addressCountry: "NG",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: "6.5244",
      longitude: "3.3792",
    },
    areaServed: {
      "@type": "City",
      name: "Lagos",
      containedIn: {
        "@type": "Country",
        name: "Nigeria",
      },
    },
    priceRange: "₦₦₦",
    openingHours: "Mo-Su 00:00-23:59",
  };
}
