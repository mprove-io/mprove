import { Result } from '@praha/byethrow';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { withLockedMergeDraft } from '#backend/functions/merge/with-locked-merge-draft/with-locked-merge-draft';
import type { DbService } from '#backend/services/db/db.service';
import type { DiscardMergeDraftError } from '#backend/types/function-errors/discard-merge-draft-error';

export async function discardMergeDraft(item: {
  db: DbService;
  context: MergeContext;
  revision: string;
}): Result.ResultAsync<Record<string, never>, DiscardMergeDraftError> {
  let { db, context, revision } = item;

  return withLockedMergeDraft<Record<string, never>>({
    db: db,
    context: context,
    revision: revision,
    run: async (_draft, tx, owner) => {
      await tx.delete(drafts).where(owner);

      return Result.succeed({});
    }
  });
}
