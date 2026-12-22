import { Result } from '@praha/byethrow';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { runGitMerge } from '#backend/functions/merge/run-git-merge/run-git-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { GetMergeDraftError } from '#backend/types/function-errors/get-merge-draft-error';
import type { ToBackendGetMergeDraftOutput } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-output';

export async function getMergeDraft(item: {
  db: DbService;
  rpcService: RpcService;
  tabService: TabService;
  context: MergeContext;
}): Result.ResultAsync<ToBackendGetMergeDraftOutput, GetMergeDraftError> {
  return Result.pipe(
    Result.succeed(item),
    Result.andThen(v =>
      runGitMerge({
        action: 'get',
        db: v.db,
        rpcService: v.rpcService,
        tabService: v.tabService,
        context: v.context
      })
    ),
    Result.map((v): ToBackendGetMergeDraftOutput => {
      if (v.kind !== 'preview') {
        throw new Error('Unexpected merge completion while reading a draft');
      }

      return { mergeDraft: v.mergeDraft };
    })
  );
}
