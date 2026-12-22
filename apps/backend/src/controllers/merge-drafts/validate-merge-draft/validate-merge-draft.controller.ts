import { Body, Controller, Logger, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import { validateMergeDraft } from '#backend/controllers/merge-drafts/validate-merge-draft/validate-merge-draft/validate-merge-draft';
import {
  type ToBackendValidateMergeDraftRequestDto,
  ToBackendValidateMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/validate-merge-draft/validate-merge-draft.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import { TabService } from '#backend/services/tab/tab.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';

@ApiTags('MergeDrafts')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class ValidateMergeDraftController {
  constructor(
    private db: DbService,
    private cs: ConfigService<BackendConfig>,
    private tabService: TabService,
    private rpcService: RpcService,
    private logger: Logger
  ) {}

  @Post('api/ToBackendValidateMergeDraft' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'ValidateMergeDraft',
    description: 'Validate a saved merge draft'
  })
  @ApiOkResponse({
    type: ToBackendValidateMergeDraftResponseDto
  })
  async validateMergeDraft(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendValidateMergeDraftRequestDto
  ): Promise<BackendResultForOperation<'validateMergeDraft'>> {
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
        validateMergeDraft({
          db: this.db,
          cs: this.cs,
          tabService: this.tabService,
          rpcService: this.rpcService,
          logger: this.logger,
          context: v.context,
          revision: v.input.revision
        })
      )
    );
  }
}
