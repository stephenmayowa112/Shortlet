import { getAdapterReadiness } from "@/lib/config/env";
import { createInMemoryRepositories } from "@/lib/repositories/memory-store";
import { createSupabaseRepositories } from "@/lib/repositories/supabase-store";
import type { RepositoryBundle } from "@/lib/repositories/types";

export * from "@/lib/repositories/types";
export {
  FirestoreAvailabilityRepository,
  expandDeterministicSlotIds,
} from "@/lib/repositories/firestore-availability-repo";
export { createInMemoryRepositories } from "@/lib/repositories/memory-store";
export { createSupabaseRepositories } from "@/lib/repositories/supabase-store";
export { fetchApprovedPublicListingsCountFromFirestore } from "@/lib/repositories/client-listings";

declare global {
  var __shortletConnectRepos: RepositoryBundle | undefined;
}

/**
 * Single server-side repository access point.
 * Uses Supabase when NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are
 * configured; falls back to the portable in-memory store for preview/local dev
 * while /api/health?detailed=true continues reporting missing Supabase config.
 */
export function getRepositories(): RepositoryBundle {
  if (!globalThis.__shortletConnectRepos) {
    const readiness = getAdapterReadiness();
    globalThis.__shortletConnectRepos =
      readiness.databaseMode === "supabase_configured"
        ? createSupabaseRepositories()
        : createInMemoryRepositories({ seedDemo: readiness.demoSeedEnabled });
  }
  return globalThis.__shortletConnectRepos;
}

export function resetRepositoriesForTests(options?: { seedDemo?: boolean }): RepositoryBundle {
  globalThis.__shortletConnectRepos = createInMemoryRepositories({
    seedDemo: options?.seedDemo ?? false,
  });
  return globalThis.__shortletConnectRepos;
}
