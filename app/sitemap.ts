import type { MetadataRoute } from "next";
import { getCanonicalAppUrl } from "@/lib/config/env";
import type { PublicListing } from "@/lib/types";

async function getPublicListings(): Promise<PublicListing[]> {
  try {
    const baseUrl = getCanonicalAppUrl();
    const res = await fetch(`${baseUrl}/api/listings/public`, {
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return [];
    }

    const data = (await res.json()) as PublicListing[] | { listings?: PublicListing[] };
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.listings)
      ? data.listings
      : null;

    if (!list) {
      console.warn("Public listings API did not return a listings array:", data);
      return [];
    }

    return list;
  } catch (error) {
    console.error("Error fetching listings for sitemap:", error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalAppUrl();
  const now = new Date();

  // Get all public listings
  const listings = await getPublicListings();

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/policies/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/policies/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/policies/booking_rules`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Dynamic listing pages
  const listingPages: MetadataRoute.Sitemap = Array.isArray(listings) 
    ? listings.map((listing) => ({
        url: `${baseUrl}/listing/${listing.listingId}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }))
    : [];

  return [...staticPages, ...listingPages];
}
