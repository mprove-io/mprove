import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import { and, desc, eq, gte, inArray, lt, ne, notInArray } from 'drizzle-orm';
import {
  type ToBackendGetSessionsListRequestDto,
  ToBackendGetSessionsListResponseDto
} from '#backend/controllers/sessions/get-sessions-list/get-sessions-list.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import { membersTable } from '#backend/drizzle/postgres/tables/members';
import { projectsTable } from '#backend/drizzle/postgres/tables/projects';
import type { SessionTab } from '#backend/drizzle/postgres/tables/sessions';
import { sessionsTable } from '#backend/drizzle/postgres/tables/sessions';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { tabsToSessionApis } from '#backend/functions/db/sessions/tabs-to-session-apis/tabs-to-session-apis';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { EditorSandboxService } from '#backend/services/editor/editor-sandbox/editor-sandbox.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { GetSessionListError } from '#common/types/backend/function-errors/get-session-list-error';
import type { SessionType } from '#common/types/backend/parts/session/session-type';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendGetSessionsListOutput } from '#common/types/backend/routes/sessions/get-sessions-list/get-sessions-list-output';

@ApiTags('Sessions')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class GetSessionsListController {
  constructor(
    private editorSandboxService: EditorSandboxService,
    private db: DbService
  ) {}

  @Post('api/ToBackendGetSessionsList' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'GetSessionsList',
    description: 'List the user sessions'
  })
  @ApiOkResponse({
    type: ToBackendGetSessionsListResponseDto
  })
  async getSessionsList(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendGetSessionsListRequestDto
  ): Promise<BackendResultForOperation<'getSessionsList'>> {
    return Result.pipe(
      Result.succeed({
        projectId: body.input.projectId,
        currentSessionId: body.input.currentSessionId,
        includeArchived: body.input.includeArchived,
        archivedLimit: body.input.archivedLimit,
        archivedBeforeActivityTs: body.input.archivedBeforeActivityTs,
        sessionType: body.input.sessionType,
        userId: user.userId
      }),
      Result.bind('project', v =>
        this.db.projects.findFirstCheckExists({
          where: eq(projectsTable.projectId, v.projectId)
        })
      ),
      Result.andThrough(v =>
        this.db.members.findFirstCheckExists({
          where: and(
            eq(membersTable.memberId, v.userId),
            eq(membersTable.projectId, v.projectId)
          )
        })
      ),
      Result.bind('editorSessions', async v =>
        v.project.e2bApiKey && v.sessionType === 'Editor'
          ? this.db.sessions.findMany({
              where: and(
                eq(sessionsTable.projectId, v.projectId),
                eq(sessionsTable.userId, v.userId),
                eq(sessionsTable.type, 'Editor'),
                inArray(sessionsTable.status, ['Active', 'Paused'])
              )
            })
          : Result.succeed<SessionTab[]>([])
      ),
      Result.andThrough(async v => {
        if (v.project.e2bApiKey && v.sessionType === 'Editor') {
          await this.editorSandboxService.syncEditorSessionsStatus({
            editorSessions: v.editorSessions,
            e2bApiKey: v.project.e2bApiKey
          });
        }

        return Result.succeed();
      }),
      Result.andThen(v =>
        this.getSessionList({
          projectId: v.projectId,
          userId: v.userId,
          currentSessionId: v.currentSessionId,
          includeArchived: v.includeArchived,
          archivedLimit: v.archivedLimit,
          archivedBeforeActivityTs: v.archivedBeforeActivityTs,
          sessionType: v.sessionType
        })
      )
    );
  }

  private async getSessionList(item: {
    projectId: string;
    userId: string;
    currentSessionId?: string;
    includeArchived?: boolean;
    archivedLimit?: number;
    archivedBeforeActivityTs?: number;
    sessionType: SessionType;
  }): Result.ResultAsync<ToBackendGetSessionsListOutput, GetSessionListError> {
    return Result.pipe(
      Result.succeed({
        ...item,
        archivedPageLimit: item.archivedLimit ?? 10
      }),
      Result.bind('sessions', v =>
        this.db.sessions.findMany({
          where: and(
            eq(sessionsTable.projectId, v.projectId),
            eq(sessionsTable.userId, v.userId),
            notInArray(sessionsTable.status, ['Deleted', 'Archived']),
            eq(sessionsTable.type, v.sessionType)
          ),
          orderBy: [desc(sessionsTable.lastActivityTs)]
        })
      ),
      Result.bind('baseConditions', v =>
        Result.succeed([
          eq(sessionsTable.projectId, v.projectId),
          eq(sessionsTable.userId, v.userId),
          eq(sessionsTable.status, 'Archived'),
          isDefined(v.currentSessionId)
            ? ne(sessionsTable.sessionId, v.currentSessionId)
            : undefined,
          eq(sessionsTable.type, v.sessionType)
        ])
      ),
      // All archived sessions above cursor (previously loaded + newly archived)
      Result.bind('aboveCursorSessions', async v =>
        v.includeArchived === true && isDefined(v.archivedBeforeActivityTs)
          ? this.db.sessions.findMany({
              where: and(
                ...v.baseConditions,
                gte(sessionsTable.lastActivityTs, v.archivedBeforeActivityTs)
              ),
              orderBy: [desc(sessionsTable.lastActivityTs)]
            })
          : Result.succeed<SessionTab[]>([])
      ),
      // Next page below cursor, or first load when no cursor is provided
      Result.bind('archivedPageSessions', async v =>
        v.includeArchived === true
          ? this.db.sessions.findMany({
              where: and(
                ...v.baseConditions,
                isDefined(v.archivedBeforeActivityTs)
                  ? lt(sessionsTable.lastActivityTs, v.archivedBeforeActivityTs)
                  : undefined
              ),
              orderBy: [desc(sessionsTable.lastActivityTs)],
              limit: v.archivedPageLimit + 1
            })
          : Result.succeed<SessionTab[]>([])
      ),
      Result.bind('hasMoreArchived', async v =>
        v.includeArchived === true
          ? Result.succeed(v.archivedPageSessions.length > v.archivedPageLimit)
          : this.db.sessions.isExist({
              where: and(...v.baseConditions)
            })
      ),
      Result.bind('listedSessions', v =>
        Result.succeed<SessionTab[]>([
          ...v.sessions,
          ...v.aboveCursorSessions,
          ...(v.hasMoreArchived
            ? v.archivedPageSessions.slice(0, v.archivedPageLimit)
            : v.archivedPageSessions)
        ])
      ),
      Result.bind('currentSession', async v => {
        let isCurrentSessionIncluded: boolean = v.listedSessions.some(
          session => session.sessionId === v.currentSessionId
        );

        return v.currentSessionId && isCurrentSessionIncluded === false
          ? this.db.sessions.findFirst({
              where: and(
                eq(sessionsTable.sessionId, v.currentSessionId),
                eq(sessionsTable.projectId, v.projectId),
                eq(sessionsTable.userId, v.userId),
                eq(sessionsTable.type, v.sessionType)
              )
            })
          : Result.succeed(undefined);
      }),
      Result.bind('apiSessions', v =>
        tabsToSessionApis({
          sessions: isUndefined(v.currentSession)
            ? v.listedSessions
            : [...v.listedSessions, v.currentSession],
          db: this.db
        })
      ),
      Result.map(
        (v): ToBackendGetSessionsListOutput => ({
          sessions: v.apiSessions,
          hasMoreArchived: v.hasMoreArchived
        })
      )
    );
  }
}
