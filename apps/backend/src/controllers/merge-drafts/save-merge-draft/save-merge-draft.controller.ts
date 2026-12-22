import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import { saveMergeDraft } from '#backend/controllers/merge-drafts/save-merge-draft/save-merge-draft/save-merge-draft';
import {
  type ToBackendSaveMergeDraftRequestDto,
  ToBackendSaveMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/save-merge-draft/save-merge-draft.dto';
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
export class SaveMergeDraftController {
  constructor(
    private db: DbService,
    private rpcService: RpcService,
    private tabService: TabService,
    private cs: ConfigService<BackendConfig>
  ) {}

  @Post('api/ToBackendSaveMergeDraft' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'SaveMergeDraft',
    description: 'Save merge edits and commit message'
  })
  @ApiOkResponse({
    type: ToBackendSaveMergeDraftResponseDto
  })
  async saveMergeDraft(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendSaveMergeDraftRequestDto
  ): Promise<BackendResultForOperation<'saveMergeDraft'>> {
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
        saveMergeDraft({
          db: this.db,
          rpcService: this.rpcService,
          tabService: this.tabService,
          context: v.context,
          revision: v.input.revision,
          edit: v.input.edit,
          clearPath: v.input.clearPath,
          resetAll: v.input.resetAll,
          message: v.input.message
        })
      )
    );
  }
}
