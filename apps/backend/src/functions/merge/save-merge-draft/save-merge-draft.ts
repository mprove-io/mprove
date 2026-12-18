import { isDeepStrictEqual } from 'node:util';
import { Result } from '@praha/byethrow';
import { and, eq, type SQL, sql } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { SaveMergeDraftError } from '#backend/types/function-errors/save-merge-draft-error';
import { makeId } from '#common/functions/make-id/make-id';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { ToBackendSaveMergeDraftOutput } from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-output';
import type { MergeDraftData } from '#common/types/disk/parts/repo/merge-draft-data';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';

export async function saveMergeDraft(item: {
  db: DbService;
  context: MergeContext;
  revision: string;
  edits: MergeEdit[];
  message: string;
}): Result.ResultAsync<ToBackendSaveMergeDraftOutput, SaveMergeDraftError> {
  let { db, context, revision, edits, message } = item;

  let draftResult: Result.Result<MergeDraft, GetMergeDraftCheckExistsError> =
    await getMergeDraftCheckExists({
      db: db,
      context: context,
      revision: revision
    });

  if (Result.isFailure(draftResult)) {
    return draftResult;
  }

  let draft: MergeDraftData = draftResult.value.data;

  let paths: Set<string> = new Set(draft.files.map(file => file.path));

  if (edits.some(edit => !paths.delete(edit.path))) {
    return Result.fail({
      code: 'BACKEND_INVALID_REQUEST',
      displayData: []
    });
  }

  let previousByPath: Map<string, MergeEdit> = new Map(
    draft.edits.map(edit => [edit.path, edit])
  );

  let isFileChange: boolean =
    draft.edits.length !== edits.length ||
    edits.some(edit => !isDeepStrictEqual(previousByPath.get(edit.path), edit));

  let nextRevision: string = makeId();

  let changes: string = JSON.stringify({
    edits: edits,
    message: message
  });

  let data: SQL = isFileChange
    ? sql`${drafts.data} - 'errors'`
    : sql`${drafts.data}`;

  let updatedEnts: { mergeDraftFullId: string }[] = await db.drizzle
    .update(drafts)
    .set({
      revision: nextRevision,
      data: sql`${data} || ${changes}::jsonb`,
      serverTs: makeTsNumber()
    })
    .where(
      and(
        eq(drafts.mergeDraftFullId, context.mergeDraftFullId),
        eq(drafts.revision, revision)
      )
    )
    .returning({ mergeDraftFullId: drafts.mergeDraftFullId });

  if (!updatedEnts.length) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({ revision: nextRevision });
}
