import { Result } from '@praha/byethrow';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import type { DbService } from '#backend/services/db/db.service';
import type { GetMergeDraftError } from '#backend/types/function-errors/get-merge-draft-error';
import type { ToBackendGetMergeDraftOutput } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-output';

export async function getMergeDraft(item: {
  db: DbService;
  context: MergeContext;
}): Result.ResultAsync<ToBackendGetMergeDraftOutput, GetMergeDraftError> {
  return Result.pipe(
    Result.succeed(item),
    Result.andThen(v =>
      getMergeDraftCheckExists({ db: v.db, context: v.context })
    ),
    Result.map(
      (v): ToBackendGetMergeDraftOutput => ({
        mergeDraft: v.apiMergeDraft
      })
    )
  );
}
