import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendGetMergeDraftRequestDto,
  ToBackendGetMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/get-merge-draft/get-merge-draft.dto';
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
import type { ToBackendGetMergeDraftOutput } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-output';

@ApiTags('MergeDrafts')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class GetMergeDraftController {
  constructor(
    private db: DbService,
    private rpcService: RpcService,
    private tabService: TabService,
    private cs: ConfigService<BackendConfig>
  ) {}

  @Post('api/ToBackendGetMergeDraft' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'GetMergeDraft',
    description: 'Get a saved merge draft'
  })
  @ApiOkResponse({
    type: ToBackendGetMergeDraftResponseDto
  })
  async getMergeDraft(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendGetMergeDraftRequestDto
  ): Promise<BackendResultForOperation<'getMergeDraft'>> {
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
          action: 'get',
          db: this.db,
          rpcService: this.rpcService,
          tabService: this.tabService,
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
}
