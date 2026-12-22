import { Result } from '@praha/byethrow';
import { writeMergeDraft } from '#backend/functions/db/merge-drafts/write-merge-draft/write-merge-draft';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import {
  type GetMergeDraftCheckExistsOutput,
  getMergeDraftCheckExists
} from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { SaveMergeDraftError } from '#backend/types/function-errors/save-merge-draft-error';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { makeId } from '#common/functions/make-id/make-id';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { ToBackendSaveMergeDraftOutput } from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-output';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';

export async function saveMergeDraft(item: {
  db: DbService;
  rpcService: RpcService;
  tabService: TabService;
  context: MergeContext;
  revision: string;
  edit?: MergeEdit;
  clearPath?: string;
  resetAll?: boolean;
  message: string;
}): Result.ResultAsync<ToBackendSaveMergeDraftOutput, SaveMergeDraftError> {
  let {
    db,
    rpcService,
    tabService,
    context,
    revision,
    edit,
    clearPath,
    resetAll,
    message
  } = item;

  let path: string = edit?.path ?? clearPath;

  if ((edit && clearPath) || (resetAll && isDefined(path))) {
    return Result.fail({ code: 'BACKEND_INVALID_REQUEST', displayData: [] });
  }

  let draftResult: Result.Result<
    GetMergeDraftCheckExistsOutput,
    GetMergeDraftCheckExistsError
  > = await getMergeDraftCheckExists({
    db: db,
    rpcService: rpcService,
    tabService: tabService,
    context: context,
    load: 'header',
    path: path,
    revision: revision
  });

  if (Result.isFailure(draftResult)) {
    return draftResult;
  }

  let nextRevision: string = makeId();

  let isSaved: boolean = await writeMergeDraft({
    db: db,
    mergeDraftFullId: context.mergeDraftFullId,
    change: {
      operation: 'update',
      revision: revision,
      values: {
        revision: nextRevision,
        message: message,
        errors: resetAll || isDefined(path) ? null : undefined
      },
      resetAll: resetAll,
      fileChange: isDefined(path)
        ? {
            file: draftResult.value.files[0],
            choice: edit?.choice,
            content: edit?.content,
            isUnresolved: mergeFileState({
              file: draftResult.value.files[0],
              edit: edit
            }).isUnresolved
          }
        : undefined
    }
  });

  if (!isSaved) {
    return Result.fail({ code: 'BACKEND_MERGE_DRAFT_SUPERSEDED' });
  }

  return Result.succeed({ revision: nextRevision });
}
