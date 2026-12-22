import { Result } from '@praha/byethrow';
import { eq } from 'drizzle-orm';
import { mergeDraftsTable as drafts } from '#backend/drizzle/postgres/tables/merge-drafts';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import {
  type MergeFileStateOutput,
  mergeFileState
} from '#common/functions/merge-file-state/merge-file-state';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';

export async function getMergeDraftCheckExists(item: {
  db: DbService;
  context: MergeContext;
  revision?: string;
  allowCreate?: boolean;
  requireResolved?: boolean;
}): Result.ResultAsync<MergeDraft, GetMergeDraftCheckExistsError> {
  let { db, context, revision, allowCreate, requireResolved } = item;

  let mergeDraft = Result.unwrap(
    await db.mergeDrafts.findFirst({
      where: eq(drafts.mergeDraftFullId, context.mergeDraftFullId)
    })
  );

  if (isUndefined(mergeDraft)) {
    return allowCreate
      ? Result.succeed(undefined)
      : Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
  }

  if (!allowCreate && mergeDraft.data.isPull !== context.isPull) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' });
  }

  if (isDefined(revision) && mergeDraft.revision !== revision) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  let apiMergeDraft: MergeDraft = {
    revision: mergeDraft.revision,
    data: mergeDraft.data
  };

  if (requireResolved) {
    let isAnyFileUnresolved: boolean = mergeDraft.data.files.some(file => {
      let edit: MergeEdit = mergeDraft.data.edits.find(
        x => x.path === file.path
      );

      let state: MergeFileStateOutput = mergeFileState({
        file: file,
        edit: edit
      });

      return state.isUnresolved;
    });

    if (isAnyFileUnresolved) {
      return Result.fail({ code: 'BACKEND_MERGE_DRAFT_UNRESOLVED' });
    }
  }

  return Result.succeed(apiMergeDraft);
}
