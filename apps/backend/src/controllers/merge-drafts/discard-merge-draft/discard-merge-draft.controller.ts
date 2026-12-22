import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import { discardMergeDraft } from '#backend/controllers/merge-drafts/discard-merge-draft/discard-merge-draft/discard-merge-draft';
import {
  type ToBackendDiscardMergeDraftRequestDto,
  ToBackendDiscardMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/discard-merge-draft/discard-merge-draft.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';

@ApiTags('MergeDrafts')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class DiscardMergeDraftController {
  constructor(
    private db: DbService,
    private cs: ConfigService<BackendConfig>
  ) {}

  @Post('api/ToBackendDiscardMergeDraft' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'DiscardMergeDraft',
    description: 'Discard a saved merge draft'
  })
  @ApiOkResponse({
    type: ToBackendDiscardMergeDraftResponseDto
  })
  async discardMergeDraft(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendDiscardMergeDraftRequestDto
  ): Promise<BackendResultForOperation<'discardMergeDraft'>> {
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
        discardMergeDraft({
          db: this.db,
          context: v.context,
          revision: v.input.revision
        })
      )
    );
  }
}
