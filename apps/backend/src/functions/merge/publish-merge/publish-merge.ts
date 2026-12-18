import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { completeMerge } from '#backend/functions/merge/publish-merge/complete-merge/complete-merge';
import {
  type RunGitMergeOutput,
  runGitMerge
} from '#backend/functions/merge/run-git-merge/run-git-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { PublishMergeError } from '#backend/types/function-errors/publish-merge-error';
import type { RunGitMergeError } from '#backend/types/function-errors/run-git-merge-error';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ToBackendMergeRepoOutput } from '#common/types/backend/routes/repos/merge-repo/merge-repo-output';

export async function publishMerge(item: {
  db: DbService;
  cs: ConfigService<BackendConfig>;
  tabService: TabService;
  rpcService: RpcService;
  logger: Logger;
  context: MergeContext;
  revision?: string;
}): Result.ResultAsync<ToBackendMergeRepoOutput, PublishMergeError> {
  let { db, cs, tabService, rpcService, logger, context, revision } = item;

  let gitMergeResult: Result.Result<RunGitMergeOutput, RunGitMergeError> =
    await runGitMerge({
      db: db,
      tabService: tabService,
      rpcService: rpcService,
      context: context,
      revision: revision,
      action: isUndefined(revision) ? 'resume' : 'commit'
    });

  if (Result.isFailure(gitMergeResult)) {
    return gitMergeResult;
  }

  if (gitMergeResult.value.kind === 'preview') {
    return Result.succeed({
      isPreview: true,
      mergeDraft: gitMergeResult.value.mergeDraft
    });
  }

  if (gitMergeResult.value.kind !== 'completed') {
    throw new Error('Unexpected refresh response during publication');
  }

  return completeMerge({
    db: db,
    cs: cs,
    tabService: tabService,
    rpcService: rpcService,
    logger: logger,
    context: context,
    output: gitMergeResult.value
  });
}
