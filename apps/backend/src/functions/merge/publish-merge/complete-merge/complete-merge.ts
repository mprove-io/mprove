import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { and, eq } from 'drizzle-orm';
import type { BackendConfig } from '#backend/config/backend-config';
import { bridgesTable } from '#backend/drizzle/postgres/tables/bridges';
import { rebuildBlockmlBranchBridges } from '#backend/functions/blockml/rebuild-blockml-branch-bridges/rebuild-blockml-branch-bridges';
import { memberTabToApi } from '#backend/functions/db/members/member-tab-to-api/member-tab-to-api';
import { getModelPartXs } from '#backend/functions/db/models/get-model-part-xs/get-model-part-xs';
import { getStructCheckExists } from '#backend/functions/db/structs/get-struct-check-exists/get-struct-check-exists';
import { structTabToApi } from '#backend/functions/db/structs/struct-tab-to-api/struct-tab-to-api';
import type { MergeContext } from '#backend/functions/merge/authorize-merge/authorize-merge';
import type { DbService } from '#backend/services/db/db.service';
import type { RpcService } from '#backend/services/rpc/rpc.service';
import type { TabService } from '#backend/services/tab/tab.service';
import type { CompleteMergeError } from '#backend/types/function-errors/complete-merge-error';
import type { ToBackendMergeRepoOutput } from '#common/types/backend/routes/repos/merge-repo/merge-repo-output';
import type { ToDiskMergeRepoOutput } from '#common/types/disk/routes/repos/merge-repo/merge-repo-output';

export async function completeMerge(item: {
  db: DbService;
  cs: ConfigService<BackendConfig>;
  tabService: TabService;
  rpcService: RpcService;
  logger: Logger;
  context: MergeContext;
  output: Extract<ToDiskMergeRepoOutput, { kind: 'completed' }>;
}): Result.ResultAsync<ToBackendMergeRepoOutput, CompleteMergeError> {
  return Result.pipe(
    Result.succeed(item),
    Result.bind('branchBridges', v =>
      v.db.bridges.findMany({
        where: and(
          eq(bridgesTable.projectId, v.context.branch.projectId),
          eq(bridgesTable.repoId, v.context.branch.repoId),
          eq(bridgesTable.branchId, v.context.branch.branchId)
        )
      })
    ),
    Result.andThrough(v =>
      rebuildBlockmlBranchBridges({
        branchBridges: v.branchBridges,
        envId: v.context.envId,
        traceId: v.context.traceId,
        orgId: v.context.project.orgId,
        projectId: v.context.branch.projectId,
        repoId: v.context.branch.repoId,
        diskFiles: v.output.files,
        mproveDir: v.output.mproveDir,
        db: v.db,
        tabService: v.tabService,
        rpcService: v.rpcService,
        cs: v.cs,
        logger: v.logger
      })
    ),
    Result.andThrough(v =>
      v.db.write({
        insertOrUpdate: {
          bridges: [...v.branchBridges]
        }
      })
    ),
    Result.bind('currentBridge', v =>
      Result.succeed(
        v.branchBridges.find(bridge => bridge.envId === v.context.envId)
      )
    ),
    Result.bind('struct', v =>
      getStructCheckExists({
        structId: v.currentBridge.structId,
        projectId: v.context.branch.projectId,
        cs: v.cs,
        db: v.db
      })
    ),
    Result.bind('modelPartXs', v =>
      getModelPartXs({
        structId: v.struct.structId,
        apiUserMember: memberTabToApi({
          member: v.context.userMember
        }),
        db: v.db
      })
    ),
    Result.map(
      (v): ToBackendMergeRepoOutput => ({
        isPreview: false,
        repo: v.output.repo,
        struct: structTabToApi({
          struct: v.struct,
          modelPartXs: v.modelPartXs
        }),
        needValidate: v.currentBridge.needValidate
      })
    )
  );
}
