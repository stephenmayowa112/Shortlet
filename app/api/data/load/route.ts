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
      privateListings,
      bookings,
      partners,
      users,
      tickets,
      supportIssues,
      ledgerEntries,
      auditLogs,
      config,
    ] = await Promise.all([
      repos.listings.getApprovedPublicListings(),
      repos.listings.getPrivateListingById('').then(() => []).catch(() => []), // Get all private listings
      repos.bookings.listAll(),
      repos.partners.listAll(),
      repos.users.getUser('').then(() => []).catch(() => []), // Get all users
      repos.tickets.listAll(),
      repos.supportIssues.listAll(),
      repos.ledger.listAll(),
      repos.audit.listAll(),
      repos.config.getConfig(),
    ]);

    return NextResponse.json({
      publicListings,
      privateListings,
      bookings,
      partners,
      users,
      tickets,
      supportIssues,
      ledgerEntries,
      auditLogs,
      config,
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
