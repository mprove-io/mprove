import { Body, Controller, Logger, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendPullRepoRequestDto,
  ToBackendPullRepoResponseDto
} from '#backend/controllers/repos/pull-repo/pull-repo.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { publishMerge } from '#backend/functions/merge/publish-merge/publish-merge';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import { TabService } from '#backend/services/tab/tab.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';

@ApiTags('Repos')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class PullRepoController {
  constructor(
    private db: DbService,
    private cs: ConfigService<BackendConfig>,
    private tabService: TabService,
    private rpcService: RpcService,
    private logger: Logger
  ) {}

  @Post('api/ToBackendPullRepo' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'PullRepo',
    description: 'Pull remote changes'
  })
  @ApiOkResponse({
    type: ToBackendPullRepoResponseDto
  })
  async pullRepo(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendPullRepoRequestDto
  ): Promise<BackendResultForOperation<'pullRepo'>> {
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
          theirBranchId: v.input.branchId,
          isTheirBranchRemote: true,
          isPull: true,
          user: v.user,
          traceId: v.traceId
        })
      ),
      Result.andThen(v =>
        publishMerge({
          db: this.db,
          cs: this.cs,
          tabService: this.tabService,
          rpcService: this.rpcService,
          logger: this.logger,
          context: v.context
        })
      )
    );
  }
}
