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
 * Single server-side repository access point. Persistent runtime traffic uses
 * Supabase; tests can explicitly install the in-memory implementation below.
 */
export function getRepositories(): RepositoryBundle {
  if (!globalThis.__shortletConnectRepos) {
    globalThis.__shortletConnectRepos = createSupabaseRepositories();
  }
  return globalThis.__shortletConnectRepos;
}

export function resetRepositoriesForTests(options?: { seedDemo?: boolean }): RepositoryBundle {
  globalThis.__shortletConnectRepos = createInMemoryRepositories({
    seedDemo: options?.seedDemo ?? false,
  });
  return globalThis.__shortletConnectRepos;
}
