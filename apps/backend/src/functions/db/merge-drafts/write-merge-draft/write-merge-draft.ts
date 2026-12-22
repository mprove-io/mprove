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
import { isMergeChange } from '#common/functions/is-merge-change/is-merge-change';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { MergeChoice } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';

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
          file: MergeFile;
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
    }

    let owner: SQL = eq(rows.mergeDraftFullId, mergeDraftFullId);

    if (isDefined(change.mergeDraftFiles)) {
      // Only the winning parent write can replace the snapshot. A recreated
      // draft reuses its ID and may still have orphaned files.
      await tx.delete(rows).where(owner);

      // Keep multi-row inserts below PostgreSQL's bind parameter limit.
      for (let i = 0; i < change.mergeDraftFiles.length; i += 500) {
        await db.txWriteUnwrap({
          tx: tx,
          insert: { mergeDraftFiles: change.mergeDraftFiles.slice(i, i + 500) }
        });
      }
    } else if (change.operation === 'update') {
      if (change.resetAll) {
        await tx
          .delete(rows)
          .where(and(owner, eq(rows.isInitialChange, false)));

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
        let { file, choice, content, isUnresolved } = change.fileChange;

        let fileIdentity: SQL = and(owner, eq(rows.path, file.path));

        if (isUndefined(choice) && !isMergeChange({ file: file })) {
          await tx.delete(rows).where(fileIdentity);

          return true;
        }

        let values: Partial<MergeDraftFileTab> = {
          choice: choice ?? null,
          content: content ?? null,
          isUnresolved: isUnresolved,
          serverTs: makeTsNumber()
        };

        let saved: { path: string }[] = await tx
          .update(rows)
          .set(values)
          .where(fileIdentity)
          .returning({ path: rows.path });

        if (saved.length === 0) {
          let mergeDraftFile: MergeDraftFileTab = {
            mergeDraftFullId: mergeDraftFullId,
            path: file.path,
            isConflict: file.isConflict,
            isInitialChange: isMergeChange({ file: file }),
            isUnresolved: isUnresolved,
            target: file.target ?? null,
            source: file.source ?? null,
            initial: file.initial ?? null,
            choice: choice,
            content: content ?? null,
            serverTs: makeTsNumber()
          };

          await db.txWriteUnwrap({
            tx: tx,
            insert: { mergeDraftFiles: [mergeDraftFile] }
          });
        }
      }
    }

    return true;
  });

  return isWritten;
}
