import { isDeepStrictEqual } from 'node:util';
import { Result } from '@praha/byethrow';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { withLockedMergeDraft } from '#backend/functions/merge/with-locked-merge-draft/with-locked-merge-draft';
import { makeTsNumber } from '#backend/functions/ts/make-ts-number/make-ts-number';
import type { DbService } from '#backend/services/db/db.service';
import type { SaveMergeDraftError } from '#backend/types/function-errors/save-merge-draft-error';
import { makeId } from '#common/functions/make-id/make-id';
import type { BackendInvalidRequestError } from '#common/types/backend/errors/backend-invalid-request-error';
import type { ToBackendSaveMergeDraftOutput } from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-output';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';

export async function saveMergeDraft(item: {
  db: DbService;
  context: MergeContext;
  revision: string;
  edits: MergeEdit[];
  message: string;
}): Result.ResultAsync<ToBackendSaveMergeDraftOutput, SaveMergeDraftError> {
  let { db, context, revision, edits, message } = item;

  return withLockedMergeDraft<
    ToBackendSaveMergeDraftOutput,
    BackendInvalidRequestError
  >({
    db: db,
    context: context,
    revision: revision,
    run: async (draft, tx, owner) => {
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

      if (
        draft.edits.length !== edits.length ||
        edits.some(
          edit => !isDeepStrictEqual(previousByPath.get(edit.path), edit)
        )
      ) {
        delete draft.errors;
      }

      draft.edits = edits;
      draft.message = message;
      draft.revision = makeId();

      await tx
        .update(drafts)
        .set({
          data: draft,
          serverTs: makeTsNumber()
        })
        .where(owner);

      return Result.succeed({ revision: draft.revision });
    }
  });
}
