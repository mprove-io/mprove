import { Result } from '@praha/byethrow';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { withLockedMergeDraft } from '#backend/functions/merge/with-locked-merge-draft/with-locked-merge-draft';
import type { DbService } from '#backend/services/db/db.service';
import type { GetMergeDraftError } from '#backend/types/function-errors/get-merge-draft-error';
import type { ToBackendGetMergeDraftOutput } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-output';

export async function getMergeDraft(item: {
  db: DbService;
  context: MergeContext;
}): Result.ResultAsync<ToBackendGetMergeDraftOutput, GetMergeDraftError> {
  let { db, context } = item;

  return withLockedMergeDraft<ToBackendGetMergeDraftOutput>({
    db: db,
    context: context,
    run: async draft => Result.succeed({ mergeDraft: draft })
  });
}
