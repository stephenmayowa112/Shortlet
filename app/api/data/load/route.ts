import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/data/load
 * Load all data for the marketplace
 * Returns: listings, bookings, partners, staff, tickets, audit logs, etc.
 */
export async function GET(req: NextRequest) {
  try {
    const repos = getRepositories();

    // Load all data in parallel
    const [
      publicListings,
      bookings,
      partners,
      tickets,
      supportIssues,
      ledgerEntries,
      auditLogs,
      config,
    ] = await Promise.all([
      repos.listings.getApprovedPublicListings(),
      repos.bookings.listAll(),
      repos.partners.listAll(),
      repos.tickets.listAll(),
      repos.supportIssues.listAll(),
      repos.ledger.listAll(),
      repos.audit.listAll(),
      repos.config.getConfig(),
    ]);

    // Note: Private listings and users need separate queries
    // For now, returning empty arrays to maintain compatibility
    
    return NextResponse.json({
      publicListings,
      privateListings: [], // TODO: Add method to fetch all private listings
      bookings,
      partners,
      users: [], // TODO: Add method to fetch all users
      tickets,
      supportIssues,
      ledgerEntries,
      auditLogs,
      config,
      featureCatalogue: [], // TODO: Add to repositories
      inspections: [],
      reviews: [],
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Data load error:', error);
    return NextResponse.json(
      { error: 'Failed to load data', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
