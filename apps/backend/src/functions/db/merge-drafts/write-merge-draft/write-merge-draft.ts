import { and, eq, isNotNull, type SQL, sql } from 'drizzle-orm';
import {
  type MergeDraftFileTab,
  mergeDraftFilesTable as rows
} from '#backend/drizzle/postgres/tables/merge-draft-files';
import {
  mergeDraftsTable as drafts,
  type MergeDraftTab
} from '#backend/drizzle/postgres/tables/merge-drafts';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { MergeChoice } from '#common/types/disk/parts/repo/merge-edit';

export async function writeMergeDraft(item: {
  db: DbService;
  mergeDraftFullId: string;
  change:
    | {
        operation: 'insert';
        mergeDraft: MergeDraftTab;
        mergeDraftFiles: MergeDraftFileTab[];
      }
    | {
        operation: 'update';
        revision: string;
        values: Partial<MergeDraftTab>;
        mergeDraftFiles?: MergeDraftFileTab[];
        resetAll?: boolean;
        fileChange?: {
          path: string;
          choice?: MergeChoice;
          content?: string;
          isUnresolved: boolean;
        };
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

      if (!isInserted) {
        return false;
      }
    } else {
      let updated: { revision: string }[] = await tx
        .update(drafts)
        .set({ ...change.values, serverTs: makeTsNumber() })
        .where(and(identity, eq(drafts.revision, change.revision)))
        .returning({ revision: drafts.revision });

      if (updated.length === 0) {
        return false;
      }

      let owner: SQL = eq(rows.mergeDraftFullId, mergeDraftFullId);

      if (isDefined(change.mergeDraftFiles)) {
        await tx.delete(rows).where(owner);
      } else if (change.resetAll) {
        let reset: Partial<MergeDraftFileTab> = {
          choice: null,
          content: null,
          serverTs: makeTsNumber()
        };

        await tx
          .update(rows)
          .set({
            ...reset,
            isUnresolved: sql<boolean>`${rows.isConflict}`
          })
          .where(and(owner, isNotNull(rows.choice)));
      } else if (isDefined(change.fileChange)) {
        let { path, choice, content, isUnresolved } = change.fileChange;

        let values: Partial<MergeDraftFileTab> = {
          choice: choice ?? null,
          content: content ?? null,
          isUnresolved: isUnresolved,
          serverTs: makeTsNumber()
        };

        await tx
          .update(rows)
          .set(values)
          .where(and(owner, eq(rows.path, path)));
      }
    }

    // Keep multi-row inserts below PostgreSQL's bind parameter limit.
    if (isDefined(change.mergeDraftFiles)) {
      for (let i = 0; i < change.mergeDraftFiles.length; i += 500) {
        await db.txWriteUnwrap({
          tx: tx,
          insert: { mergeDraftFiles: change.mergeDraftFiles.slice(i, i + 500) }
        });
      }
    }

    return true;
  });

  return isWritten;
}
