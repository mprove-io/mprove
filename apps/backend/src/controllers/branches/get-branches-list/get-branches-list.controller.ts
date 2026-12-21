import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Result } from '@praha/byethrow';
import { and, asc, eq, inArray } from 'drizzle-orm';
import {
  type ToBackendGetBranchesListRequestDto,
  ToBackendGetBranchesListResponseDto
} from '#backend/controllers/branches/get-branches-list/get-branches-list.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { BranchTab } from '#backend/drizzle/postgres/tables/branches';
import { branchesTable } from '#backend/drizzle/postgres/tables/branches';
import {
  type BridgeTab,
  bridgesTable
} from '#backend/drizzle/postgres/tables/bridges';
import { membersTable } from '#backend/drizzle/postgres/tables/members';
import { ocSessionsTable } from '#backend/drizzle/postgres/tables/oc-sessions';
import { projectsTable } from '#backend/drizzle/postgres/tables/projects';
import { sessionsTable } from '#backend/drizzle/postgres/tables/sessions';
import {
  type StructTab,
  structsTable
} from '#backend/drizzle/postgres/tables/structs';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { getEnvCheckExistsAndAccess } from '#backend/functions/db/envs/get-env-check-exists-and-access/get-env-check-exists-and-access';
import { memberTabToApi } from '#backend/functions/db/members/member-tab-to-api/member-tab-to-api';
import { tabToSessionApi } from '#backend/functions/db/sessions/tab-to-session-api/tab-to-session-api';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { EMPTY_STRUCT_ID, PROD_REPO_ID } from '#common/constants/top';
import { getBranchValidationStatus } from '#common/functions/get-branch-validation-status/get-branch-validation-status';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { BranchValidationStatus } from '#common/types/backend/parts/branches/branch-validation-status';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendGetBranchesListOutput } from '#common/types/backend/routes/branches/get-branches-list/get-branches-list-output';

@ApiTags('Branches')
@UseGuards(ThrottlerUserIdGuard)
@Controller()
export class GetBranchesListController {
  constructor(private db: DbService) {}

  @Post('api/ToBackendGetBranchesList' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'GetBranchesList',
    description: 'Get branches available to the user'
  })
  @ApiOkResponse({
    type: ToBackendGetBranchesListResponseDto
  })
  async getBranchesList(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendGetBranchesListRequestDto
  ): Promise<BackendResultForOperation<'getBranchesList'>> {
    return Result.pipe(
      Result.succeed({
        projectId: body.input.projectId,
        envId: body.input.envId,
        userId: user.userId
      }),
      Result.andThrough(v =>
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
      Result.andThrough(async v =>
        isUndefined(v.envId)
          ? Result.succeed()
          : getEnvCheckExistsAndAccess({
              db: this.db,
              projectId: v.projectId,
              envId: v.envId,
              member: v.userMember
            })
      ),
      Result.bind('sessions', v =>
        this.db.sessions.findMany({
          where: and(
            eq(sessionsTable.userId, v.userId),
            eq(sessionsTable.projectId, v.projectId)
          )
        })
      ),
      Result.bind('repoIds', v =>
        Result.succeed<string[]>([
          PROD_REPO_ID,
          v.userId,
          ...v.sessions.map(session => session.repoId)
        ])
      ),
      Result.bind('branches', v =>
        this.db.branches.findMany({
          where: and(
            eq(branchesTable.projectId, v.projectId),
            inArray(branchesTable.repoId, v.repoIds)
          ),
          orderBy: asc(branchesTable.branchId)
        })
      ),
      Result.bind('uniqueBranches', v => {
        let seen: Record<string, boolean> = {};

        let uniqueBranches: BranchTab[] = v.branches.filter(branch => {
          let key: string = `${branch.repoId}::${branch.branchId}`;

          if (seen[key]) {
            return false;
          }

          seen[key] = true;

          return true;
        });

        return Result.succeed(uniqueBranches);
      }),
      Result.bind('bridges', async v =>
        isUndefined(v.envId)
          ? Result.succeed<BridgeTab[]>([])
          : this.db.bridges.findMany({
              where: and(
                eq(bridgesTable.projectId, v.projectId),
                eq(bridgesTable.envId, v.envId),
                inArray(bridgesTable.repoId, v.repoIds)
              )
            })
      ),
      Result.bind('structIds', v =>
        Result.succeed(
          v.bridges
            .filter(
              bridge =>
                !bridge.needValidate && bridge.structId !== EMPTY_STRUCT_ID
            )
            .map(bridge => bridge.structId)
        )
      ),
      Result.bind('structs', async v =>
        v.structIds.length === 0
          ? Result.succeed<StructTab[]>([])
          : this.db.structs.findMany({
              where: and(
                eq(structsTable.projectId, v.projectId),
                inArray(structsTable.structId, v.structIds)
              )
            })
      ),
      Result.bind('statusByBranch', v => {
        let invalidStructIdSet: Set<string> = new Set(
          v.structs
            .filter(struct => struct.errors.length > 0)
            .map(struct => struct.structId)
        );

        let statusByBranch: Map<string, BranchValidationStatus> = new Map(
          v.bridges.map(bridge => [
            `${bridge.repoId}::${bridge.branchId}`,
            getBranchValidationStatus({
              structId: bridge.structId,
              needValidate: bridge.needValidate,
              hasErrors: invalidStructIdSet.has(bridge.structId)
            })
          ])
        );

        return Result.succeed(statusByBranch);
      }),
      Result.bind('sessionIds', v =>
        Result.succeed(v.sessions.map(session => session.sessionId))
      ),
      Result.bind('ocSessions', async v =>
        v.sessionIds.length > 0
          ? this.db.ocSessions.findMany({
              where: inArray(ocSessionsTable.sessionId, v.sessionIds)
            })
          : Result.succeed([])
      ),
      Result.bind('ocSessionsById', v =>
        Result.succeed(
          Object.fromEntries(
            v.ocSessions.map(ocSession => [ocSession.sessionId, ocSession])
          )
        )
      ),
      Result.map(
        (v): ToBackendGetBranchesListOutput => ({
          userMember: memberTabToApi({
            member: v.userMember
          }),
          sessionsList: v.sessions.map(session =>
            tabToSessionApi({
              session: session,
              ocSession: v.ocSessionsById[session.sessionId]
            })
          ),
          branchesList: v.uniqueBranches.map(branch => ({
            repoId: branch.repoId,
            repoType:
              branch.repoId === PROD_REPO_ID
                ? 'production'
                : branch.repoId === v.userId
                  ? 'dev'
                  : 'session',
            branchId: branch.branchId,
            validationStatus: v.statusByBranch.get(
              `${branch.repoId}::${branch.branchId}`
            )
          }))
        })
      )
    );
  }
}
