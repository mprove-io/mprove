import { Result } from '@praha/byethrow';
import { writeMergeDraft } from '#backend/functions/db/merge-drafts/write-merge-draft/write-merge-draft';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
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

  let nextRevision: string = makeId();

  let isSaved: boolean = await writeMergeDraft({
    db: db,
    mergeDraftFullId: context.mergeDraftFullId,
    change: {
      operation: 'update',
      revision: revision,
      apply: mergeDraft => {
        mergeDraft.revision = nextRevision;
        mergeDraft.data.edits = edits;
        mergeDraft.data.message = message;
      }
    }
  });

  if (!isSaved) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({ revision: nextRevision });
}
