import { and, eq, or } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import { deleteMergeDraftsWhere } from '#backend/functions/db/merge-drafts/delete-merge-drafts-where/delete-merge-drafts-where';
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
  return db.drizzle.transaction(tx =>
    deleteMergeDraftsWhere({
      tx: tx,
      where: or(
        ...snapshots.map(snapshot =>
          and(
            eq(drafts.mergeDraftFullId, snapshot.mergeDraftFullId),
            eq(drafts.revision, snapshot.revision)
          )
        )
      )
    })
  );
}
