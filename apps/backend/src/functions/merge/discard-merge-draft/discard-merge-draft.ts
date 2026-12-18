import { Result } from '@praha/byethrow';
import { and, eq } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import type { DbService } from '#backend/services/db/db.service';
import type { DiscardMergeDraftError } from '#backend/types/function-errors/discard-merge-draft-error';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';

export async function discardMergeDraft(item: {
  db: DbService;
  context: MergeContext;
  revision: string;
}): Result.ResultAsync<Record<string, never>, DiscardMergeDraftError> {
  let { db, context, revision } = item;

  let draftResult: Result.Result<MergeDraft, GetMergeDraftCheckExistsError> =
    await getMergeDraftCheckExists({
      db: db,
      context: context,
      revision: revision
    });

  if (Result.isFailure(draftResult)) {
    return draftResult;
  }

  let deletedEnts: { mergeDraftFullId: string }[] = await db.drizzle
    .delete(drafts)
    .where(
      and(
        eq(drafts.mergeDraftFullId, context.mergeDraftFullId),
        eq(drafts.revision, revision)
      )
    )
    .returning({ mergeDraftFullId: drafts.mergeDraftFullId });

  if (!deletedEnts.length) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({});
}
