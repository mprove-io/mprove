import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Result } from '@praha/byethrow';
import { and, eq } from 'drizzle-orm';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import { branchesTable } from '#backend/drizzle/postgres/tables/branches';
import { membersTable } from '#backend/drizzle/postgres/tables/members';
import { projectsTable } from '#backend/drizzle/postgres/tables/projects';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { projectTabToBaseProject } from '#backend/functions/db/projects/project-tab-to-base-project/project-tab-to-base-project';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import { TabService } from '#backend/services/tab/tab.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendGetDevRepoStatusOutput } from '#common/types/backend/routes/repos/get-dev-repo-status/get-dev-repo-status-output';
import {
  type ToBackendGetDevRepoStatusRequestDto,
  ToBackendGetDevRepoStatusResponseDto
} from './get-dev-repo-status.dto';

@ApiTags('Repos')
@UseGuards(ThrottlerUserIdGuard)
@Controller()
export class GetDevRepoStatusController {
  constructor(
    private db: DbService,
    private rpcService: RpcService,
    private tabService: TabService
  ) {}

  @Post('api/ToBackendGetDevRepoStatus' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'GetDevRepoStatus',
    description: "Get the current status of the user's Dev repository"
  })
  @ApiOkResponse({
    type: ToBackendGetDevRepoStatusResponseDto
  })
  async getDevRepoStatus(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendGetDevRepoStatusRequestDto
  ): Promise<BackendResultForOperation<'getDevRepoStatus'>> {
    return Result.pipe(
      Result.succeed({
        projectId: body.input.projectId,
        traceId: body.traceId,
        userId: user.userId
      }),
      Result.bind('project', v =>
        this.db.projects.findFirstCheckExists({
          where: eq(projectsTable.projectId, v.projectId)
        })
      ),
      Result.bind('userMember', v =>
        this.db.members.findFirstCheckExists({
          where: and(
            eq(membersTable.memberId, v.userId),
            eq(membersTable.projectId, v.projectId)
          )
        })
      ),
      Result.bind('isDevDefaultBranchListed', async v =>
        v.userMember.isEditor
          ? this.db.branches.isExist({
              where: and(
                eq(branchesTable.projectId, v.projectId),
                eq(branchesTable.repoId, v.userId),
                eq(branchesTable.branchId, v.project.defaultBranch)
              )
            })
          : Result.succeed(false)
      ),
      Result.bind('devRepo', async v =>
        v.isDevDefaultBranchListed
          ? this.rpcService
              .sendToDisk({
                request: {
                  operation: 'getCatalogNodes',
                  traceId: v.traceId,
                  input: {
                    baseProject: projectTabToBaseProject({
                      tabService: this.tabService,
                      project: v.project
                    }),
                    repoId: v.userId,
                    isFetch: false
                  }
                }
              })
              .then(result =>
                Result.succeed(
                  Result.isSuccess(result) ? result.value.repo : undefined
                )
              )
          : Result.succeed(undefined)
      ),
      Result.map(
        (v): ToBackendGetDevRepoStatusOutput => ({
          currentBranchId: v.devRepo?.currentBranchId,
          repoStatus: v.devRepo?.repoStatus,
          changesToCommitCount: v.devRepo?.changesToCommit.length
        })
      )
    );
  }
}
