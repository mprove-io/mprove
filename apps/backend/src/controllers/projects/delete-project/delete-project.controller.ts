import { Body, Controller, Logger, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import retry from 'async-retry';
import { eq } from 'drizzle-orm';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendDeleteProjectRequestDto,
  ToBackendDeleteProjectResponseDto
} from '#backend/controllers/projects/delete-project/delete-project.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import { branchesTable } from '#backend/drizzle/postgres/tables/branches';
import { bridgesTable } from '#backend/drizzle/postgres/tables/bridges';
import { cachedColumnsTable } from '#backend/drizzle/postgres/tables/cached-columns';
import { cachedPartsTable } from '#backend/drizzle/postgres/tables/cached-parts';
import { connectionsTable } from '#backend/drizzle/postgres/tables/connections';
import { envsTable } from '#backend/drizzle/postgres/tables/envs';
import { membersTable } from '#backend/drizzle/postgres/tables/members';
import { mergeDraftsTable } from '#backend/drizzle/postgres/tables/merge-drafts';
import { projectsTable } from '#backend/drizzle/postgres/tables/projects';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { getMemberCheckIsAdmin } from '#backend/functions/db/members/get-member-check-is-admin/get-member-check-is-admin';
import { deleteMergeDraftsWhere } from '#backend/functions/db/merge-drafts/delete-merge-drafts-where/delete-merge-drafts-where';
import { getRetryOption } from '#backend/functions/top/get-retry-option/get-retry-option';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendDeleteProjectOutput } from '#common/types/backend/routes/projects/delete-project/delete-project-output';

@ApiTags('Projects')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class DeleteProjectController {
  constructor(
    private rpcService: RpcService,
    private cs: ConfigService<BackendConfig>,
    private logger: Logger,
    private db: DbService
  ) {}

  @Post('api/ToBackendDeleteProject' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'DeleteProject',
    description: 'Delete a project and all its related data'
  })
  @ApiOkResponse({
    type: ToBackendDeleteProjectResponseDto
  })
  async deleteProject(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendDeleteProjectRequestDto
  ): Promise<BackendResultForOperation<'deleteProject'>> {
    return Result.pipe(
      Result.succeed({
        projectId: body.input.projectId,
        userId: user.userId,
        traceId: body.traceId
      }),
      Result.bind('project', v =>
        this.db.projects.findFirstCheckExists({
          where: eq(projectsTable.projectId, v.projectId)
        })
      ),
      Result.andThrough(v =>
        getMemberCheckIsAdmin({
          projectId: v.projectId,
          memberId: v.userId,
          db: this.db
        })
      ),
      Result.andThrough(v =>
        this.rpcService.sendToDisk({
          request: {
            operation: 'deleteProject',
            traceId: v.traceId,
            input: {
              orgId: v.project.orgId,
              projectId: v.projectId
            }
          }
        })
      ),
      Result.andThrough(async v => {
        await retry(
          async () =>
            await this.db.drizzle.transaction(async tx => {
              await tx
                .delete(projectsTable)
                .where(eq(projectsTable.projectId, v.projectId));

              await tx
                .delete(membersTable)
                .where(eq(membersTable.projectId, v.projectId));

              await tx
                .delete(connectionsTable)
                .where(eq(connectionsTable.projectId, v.projectId));

              await tx
                .delete(envsTable)
                .where(eq(envsTable.projectId, v.projectId));

              await tx
                .delete(branchesTable)
                .where(eq(branchesTable.projectId, v.projectId));

              await deleteMergeDraftsWhere({
                tx: tx,
                where: eq(mergeDraftsTable.projectId, v.projectId)
              });

              await tx
                .delete(bridgesTable)
                .where(eq(bridgesTable.projectId, v.projectId));

              await tx
                .delete(cachedPartsTable)
                .where(eq(cachedPartsTable.projectId, v.projectId));

              await tx
                .delete(cachedColumnsTable)
                .where(eq(cachedColumnsTable.projectId, v.projectId));
            }),
          getRetryOption(this.cs, this.logger)
        );

        return Result.succeed();
      }),
      Result.map((v): ToBackendDeleteProjectOutput => ({}))
    );
  }
}
