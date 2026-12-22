import { Result } from '@praha/byethrow';
import { eq } from 'drizzle-orm';
import { mergeDraftsTable } from '#backend/drizzle/postgres/tables/merge-drafts';
import { deleteMergeDrafts } from '#backend/functions/db/merge-drafts/delete-merge-drafts/delete-merge-drafts';
import type { DbService } from '#backend/services/db/db.service';
import type { HandleMergeDraftFailureError } from '#backend/types/function-errors/handle-merge-draft-failure-error';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';

export async function handleMergeDraftFailure(item: {
  db: DbService;
  mergeDraftFullId: string;
  revision: string;
  error: SendToDiskError;
}): Result.ResultAsync<never, HandleMergeDraftFailureError> {
  let { db, mergeDraftFullId, revision, error } = item;

  if (
    error.code !== 'BACKEND_ERROR_RESPONSE_FROM_DISK' ||
    error.originalError?.code !== 'DISK_MERGE_DRAFT_CLOSED'
  ) {
    return Result.fail(error);
  }

  let deletedIds: string[] = await deleteMergeDrafts({
    db: db,
    snapshots: [{ mergeDraftFullId: mergeDraftFullId, revision: revision }]
  });

  if (deletedIds.length === 0) {
    let remaining: { revision: string } =
      await db.drizzle.query.mergeDraftsTable.findFirst({
        columns: { revision: true },
        where: eq(mergeDraftsTable.mergeDraftFullId, mergeDraftFullId)
      });

    if (!remaining) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
    }

    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.fail({
    code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST',
    reason: error.originalError.reason
  });
}
