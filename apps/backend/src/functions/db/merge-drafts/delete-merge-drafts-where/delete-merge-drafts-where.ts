import { inArray, type SQL } from 'drizzle-orm';
import { mergeDraftFilesTable } from '#backend/drizzle/postgres/tables/merge-draft-files';
import { mergeDraftsTable } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { DbTransaction } from '#backend/services/db/db-transaction';

export async function deleteMergeDraftsWhere(item: {
  tx: DbTransaction;
  where: SQL;
}): Promise<string[]> {
  let { tx, where } = item;

  // Only remove files for drafts actually deleted by the guarded statement.
  let deletedIds: string[] = await tx
    .delete(mergeDraftsTable)
    .where(where)
    .returning({ mergeDraftFullId: mergeDraftsTable.mergeDraftFullId })
    .then(xs => xs.map(x => x.mergeDraftFullId));

  if (deletedIds.length > 0) {
    await tx
      .delete(mergeDraftFilesTable)
      .where(inArray(mergeDraftFilesTable.mergeDraftFullId, deletedIds));
  }

  return deletedIds;
}
