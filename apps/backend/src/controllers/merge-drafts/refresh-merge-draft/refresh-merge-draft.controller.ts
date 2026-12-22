import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendRefreshMergeDraftRequestDto,
  ToBackendRefreshMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/refresh-merge-draft/refresh-merge-draft.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { runGitMerge } from '#backend/functions/merge/run-git-merge/run-git-merge';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import { TabService } from '#backend/services/tab/tab.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendRefreshMergeDraftOutput } from '#common/types/backend/routes/repos/refresh-merge-draft/refresh-merge-draft-output';

@ApiTags('MergeDrafts')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class RefreshMergeDraftController {
  constructor(
    private db: DbService,
    private cs: ConfigService<BackendConfig>,
    private tabService: TabService,
    private rpcService: RpcService
  ) {}

  @Post('api/ToBackendRefreshMergeDraft' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'RefreshMergeDraft',
    description: 'Refresh a saved merge draft'
  })
  @ApiOkResponse({
    type: ToBackendRefreshMergeDraftResponseDto
  })
  async refreshMergeDraft(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendRefreshMergeDraftRequestDto
  ): Promise<BackendResultForOperation<'refreshMergeDraft'>> {
    return Result.pipe(
      Result.succeed({
        input: body.input,
        user: user,
        traceId: body.traceId
      }),
      Result.bind('context', v =>
        authorizeMerge({
          ...v.input,
          db: this.db,
          cs: this.cs,
          user: v.user,
          traceId: v.traceId
        })
      ),
      Result.andThen(v =>
        runGitMerge({
          db: this.db,
          tabService: this.tabService,
          rpcService: this.rpcService,
          context: v.context,
          revision: v.input.revision,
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
}
