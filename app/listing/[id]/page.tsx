import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCanonicalAppUrl } from "@/lib/config/env";
import { generateProductSchema, generateBreadcrumbSchema } from "@/lib/seo/structured-data";
import type { PublicListing } from "@/lib/types";

const CANONICAL_URL = getCanonicalAppUrl();

async function getPublicListing(id: string): Promise<PublicListing | null> {
  try {
    const res = await fetch(`${CANONICAL_URL}/api/listings/public`, {
      next: { revalidate: 300 }, // Revalidate every 5 minutes
    });

    if (!res.ok) {
      return null;
    }

    const listings: PublicListing[] = await res.json();
    return listings.find((listing) => listing.listingId === id) || null;
  } catch (error) {
    console.error("Error fetching listing:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getPublicListing(id);

  if (!listing) {
    return {
      title: "Listing Not Found - Shortlet Connect",
      description: "The listing you're looking for could not be found.",
    };
  }

  const description = `${listing.title} in ${listing.area}. ${listing.featureIds
    .slice(0, 3)
    .map((fid) => fid.replace(/_/g, " "))
    .join(", ")}`.slice(0, 155);

  return {
    title: `${listing.title} - Shortlet Connect`,
    description,
    alternates: {
      canonical: `/listing/${listing.listingId}`,
    },
    openGraph: {
      type: "website",
      url: `${CANONICAL_URL}/listing/${listing.listingId}`,
      title: `${listing.title} - Shortlet Connect`,
      description,
      images: [
        {
          url: listing.watermarkedPhotos[0],
          width: 800,
          height: 600,
          alt: listing.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${listing.title} - Shortlet Connect`,
      description,
      images: [listing.watermarkedPhotos[0]],
    },
  };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await getPublicListing(id);

  if (!listing) {
    notFound();
  }

  const productSchema = generateProductSchema(listing);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: CANONICAL_URL },
    {
      name: listing.category.charAt(0).toUpperCase() + listing.category.slice(1),
      url: `${CANONICAL_URL}?category=${listing.category}`,
    },
    { name: listing.title, url: `${CANONICAL_URL}/listing/${listing.listingId}` },
  ]);

  return (
    <>
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Page Content */}
      <div className="min-h-screen bg-[#F8F7F4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Breadcrumb Navigation */}
          <nav className="mb-6" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-stone-600">
              <li>
                <a href="/" className="hover:text-[#9A6B32] transition-colors">
                  Home
                </a>
              </li>
              <li>/</li>
              <li>
                <a
                  href={`/?category=${listing.category}`}
                  className="hover:text-[#9A6B32] transition-colors"
                >
                  {listing.category.charAt(0).toUpperCase() + listing.category.slice(1)}
                </a>
              </li>
              <li>/</li>
              <li className="text-[#111318] font-medium truncate max-w-xs">{listing.title}</li>
            </ol>
          </nav>

          {/* Listing Content */}
          <div className="bg-white rounded-2xl border border-stone-200 p-8 space-y-6">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111318] mb-3">
                {listing.title}
              </h1>
              <p className="text-lg text-stone-600">
                {listing.area} · {listing.category.charAt(0).toUpperCase() + listing.category.slice(1)}
              </p>
            </div>

            {/* Hero Image */}
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-stone-200">
              <img
                src={listing.watermarkedPhotos[0]}
                alt={listing.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Features */}
            {listing.featureIds.length > 0 && (
              <div>
                <h2 className="font-display text-xl font-semibold text-[#111318] mb-3">
                  Features & Amenities
                </h2>
                <div className="flex flex-wrap gap-2">
                  {listing.featureIds.map((feature) => (
                    <span
                      key={feature}
                      className="px-3 py-1 text-sm bg-stone-100 text-stone-700 rounded-full"
                    >
                      {feature.replace(/_/g, " ")}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Call to Action */}
            <div className="pt-6 border-t border-stone-200">
              <a
                href="/"
                className="inline-flex items-center justify-center px-8 min-h-[52px] rounded-xl bg-[#D4A259] hover:bg-[#C49147] text-[#111318] font-bold text-base shadow-lg transition-colors"
              >
                View Full Details &amp; Book
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
