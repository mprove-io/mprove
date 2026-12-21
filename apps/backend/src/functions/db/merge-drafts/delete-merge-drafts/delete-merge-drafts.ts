import { and, eq, or } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { DbService } from '#backend/services/db/db.service';

export async function deleteMergeDrafts(item: {
  db: DbService;
  snapshots: { mergeDraftFullId: string; revision: string }[];
}): Promise<string[]> {
  let { db, snapshots } = item;

  if (snapshots.length === 0) {
    return [];
  }

  // Never remove edits saved during a Git RPC.
  return db.drizzle
    .delete(drafts)
    .where(
      or(
        ...snapshots.map(snapshot =>
          and(
            eq(drafts.mergeDraftFullId, snapshot.mergeDraftFullId),
            eq(drafts.revision, snapshot.revision)
          )
        )
      )
    )
    .returning({ mergeDraftFullId: drafts.mergeDraftFullId })
    .then(xs => xs.map(x => x.mergeDraftFullId));
}
