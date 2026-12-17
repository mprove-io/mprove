import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import { logToConsoleBackend } from '#backend/functions/top/log-to-console-backend/log-to-console-backend';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import { PROD_REPO_ID } from '#common/constants/top';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { ToDiskPushRepoOutput } from '#common/types/disk/routes/repos/push-repo/push-repo-output';
import { wrapError } from '#node-common/functions/wrap-error/wrap-error';

export async function pushProductionChanges(item: {
  repoId: string;
  baseProject: BaseProject;
  branch: string;
  traceId: string;
  userAlias: string;
  rpcService: RpcService;
  cs: ConfigService<BackendConfig>;
  logger: Logger;
}): Promise<void> {
  let {
    repoId,
    baseProject,
    branch,
    traceId,
    userAlias,
    rpcService,
    cs,
    logger
  } = item;

  if (repoId !== PROD_REPO_ID) {
    return;
  }

  let context: string = `Production push for ${baseProject.projectId}/${branch} (trace ${traceId})`;

  try {
    let pushResult: Result.Result<ToDiskPushRepoOutput, SendToDiskError> =
      await rpcService.sendToDisk({
        request: {
          operation: 'pushRepo',
          traceId: traceId,
          input: {
            baseProject: baseProject,
            repoId: repoId,
            branch: branch,
            userAlias: userAlias
          }
        }
      });

    if (Result.isFailure(pushResult)) {
      let { error } = pushResult;

      let reason: string =
        error.code === 'BACKEND_ERROR_RESPONSE_FROM_DISK'
          ? (error.originalError?.code ?? error.code)
          : error.code;

      logToConsoleBackend({
        log: `${context} failed: ${reason}`,
        logLevel: 'Info',
        logger: logger,
        cs: cs
      });
    }
  } catch (error) {
    logToConsoleBackend({
      log: {
        message: `${context} failed`,
        error: error instanceof Error ? wrapError(error) : error
      },
      logLevel: 'Error',
      logger: logger,
      cs: cs
    });
  }
}
