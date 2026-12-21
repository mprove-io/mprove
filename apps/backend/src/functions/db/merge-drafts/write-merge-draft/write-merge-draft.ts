import { and, eq, type SQL } from 'drizzle-orm';
import {
  mergeDraftsTable as drafts,
  type MergeDraftEnt,
  type MergeDraftTab
} from '#backend/drizzle/postgres/tables/merge-drafts';
import type { DbService } from '#backend/services/db/db.service';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';

export async function writeMergeDraft(item: {
  db: DbService;
  mergeDraftFullId: string;
  change:
    | { operation: 'insert'; mergeDraft: MergeDraftTab }
    | {
        operation: 'update';
        revision: string;
        apply: (mergeDraft: MergeDraftTab) => void;
      };
}): Promise<boolean> {
  let { db, mergeDraftFullId, change } = item;

  let isWritten: boolean = await db.drizzle.transaction(async tx => {
    let identity: SQL = eq(drafts.mergeDraftFullId, mergeDraftFullId);

    if (change.operation === 'insert') {
      await db.txWriteUnwrap({
        tx: tx,
        insertOrDoNothing: { mergeDrafts: [change.mergeDraft] }
      });

      // The packer doesn't report conflicts. Only our new revision means we won.
      let inserted: { revision: string } =
        await tx.query.mergeDraftsTable.findFirst({
          columns: { revision: true },
          where: identity
        });

      let isInserted =
        isDefined(inserted) && inserted.revision === change.mergeDraft.revision;

      return isInserted;
    }

    // Staleness can change without advancing the revision. Apply edits to the locked row.
    let [mergeDraftEnt]: MergeDraftEnt[] = await tx
      .select()
      .from(drafts)
      .where(and(identity, eq(drafts.revision, change.revision)))
      .for('update');

    if (isUndefined(mergeDraftEnt)) {
      return false;
    }

    let mergeDraft: MergeDraftTab = db.mergeDrafts.entToTabUnwrap({
      ent: mergeDraftEnt
    });

    change.apply(mergeDraft);

    await db.txWriteUnwrap({ tx: tx, update: { mergeDrafts: [mergeDraft] } });

    return true;
  });

  return isWritten;
}
