import { and, eq, ne } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { DbService } from '#backend/services/db/db.service';

export type DraftSnapshot = {
  mergeDraftFullId: string;
  sourceCommit: string;
  revision: string;
};

export async function getMergeDraftSnapshots(item: {
  db: DbService;
  projectId: string;
  targetRepoId: string;
  targetBranchId: string;
  mergeDraftFullId: string;
}): Promise<DraftSnapshot[]> {
  let { db, projectId, targetRepoId, targetBranchId, mergeDraftFullId } = item;

  // Avoid loading every user's file contents for revision-guarded cleanup.
  let snapshots: DraftSnapshot[] = await db.drizzle
    .select({
      mergeDraftFullId: drafts.mergeDraftFullId,
      sourceCommit: drafts.sourceCommit,
      revision: drafts.revision
    })
    .from(drafts)
    .where(
      and(
        eq(drafts.projectId, projectId),
        eq(drafts.targetRepoId, targetRepoId),
        eq(drafts.targetBranchId, targetBranchId),
        ne(drafts.mergeDraftFullId, mergeDraftFullId)
      )
    );

  return snapshots;
}
