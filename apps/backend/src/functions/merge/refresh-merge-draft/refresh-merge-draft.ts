import { Result } from '@praha/byethrow';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { runGitMerge } from '#backend/functions/merge/run-git-merge/run-git-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { RefreshMergeDraftError } from '#backend/types/function-errors/refresh-merge-draft-error';
import type { ToBackendRefreshMergeDraftOutput } from '#common/types/backend/routes/repos/refresh-merge-draft/refresh-merge-draft-output';

export async function refreshMergeDraft(item: {
  db: DbService;
  tabService: TabService;
  rpcService: RpcService;
  context: MergeContext;
  revision: string;
}): Result.ResultAsync<
  ToBackendRefreshMergeDraftOutput,
  RefreshMergeDraftError
> {
  return Result.pipe(
    Result.succeed(item),
    Result.andThen(v =>
      runGitMerge({
        db: v.db,
        tabService: v.tabService,
        rpcService: v.rpcService,
        context: v.context,
        revision: v.revision,
        action: 'refresh'
      })
    ),
    Result.map(
      (v): ToBackendRefreshMergeDraftOutput =>
        v.kind === 'preview'
          ? { isIntegrated: false, mergeDraft: v.mergeDraft }
          : { isIntegrated: true }
    )
  );
}
