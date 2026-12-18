import { Result } from '@praha/byethrow';
import { eq, type SQL, sql } from 'drizzle-orm';
import {
  mergeDraftsTable as drafts,
  type MergeDraftEnt
} from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { DbTransaction } from '#backend/services/db/db-transaction';
import type { WithLockedMergeDraftError } from '#backend/types/function-errors/with-locked-merge-draft-error';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { MergeDraftData } from '#common/types/disk/parts/repo/merge-draft-data';

export async function withLockedMergeDraft<T, E = never>(item: {
  db: DbService;
  context: MergeContext;
  revision?: string;
  allowCreate?: boolean;
  requireResolved?: boolean;
  run: (
    draft: MergeDraftData,
    tx: DbTransaction,
    owner: SQL
  ) => Result.ResultAsync<T, E>;
}): Result.ResultAsync<T, WithLockedMergeDraftError | E> {
  let { db, context, revision, allowCreate, requireResolved, run } = item;

  return db.drizzle.transaction(async tx => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${context.branch.branchFullId}, 0))`
    );

    let owner: SQL = eq(drafts.mergeDraftFullId, context.mergeDraftFullId);

    let [draftEnt]: MergeDraftEnt[] = await tx
      .select()
      .from(drafts)
      .where(owner)
      .for('update');

    let draft: MergeDraftData = draftEnt?.data;

    if (!allowCreate && (!draft || draft.isPull !== context.isPull)) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
    }

    if (!isUndefined(revision) && draft.revision !== revision) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
    }

    if (
      requireResolved &&
      draft.files.some(
        file =>
          mergeFileState({
            file: file,
            edit: draft.edits.find(x => x.path === file.path)
          }).isUnresolved
      )
    ) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_UNRESOLVED' });
    }

    return run(draft, tx, owner);
  });
}
