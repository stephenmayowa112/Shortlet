import { NextResponse } from "next/server";
import { getRepositories } from "@/lib/repositories";

/**
 * Public Approved Listings API (`GET /api/listings/public`).
 * Strictly serves approved `PublicListing` records (never draft/pending/private fields).
 */
export async function GET() {
  const listings = await getRepositories().listings.getApprovedPublicListings();
  return NextResponse.json(
    { listings },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
