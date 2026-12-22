import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendDiscardMergeDraftRequestDto,
  ToBackendDiscardMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/discard-merge-draft/discard-merge-draft.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { deleteMergeDrafts } from '#backend/functions/db/merge-drafts/delete-merge-drafts/delete-merge-drafts';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { BackendMergeDraftSupersededError } from '#common/types/backend/errors/backend-merge-draft-superseded-error';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendDiscardMergeDraftOutput } from '#common/types/backend/routes/repos/discard-merge-draft/discard-merge-draft-output';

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
      Result.andThrough(v =>
        getMergeDraftCheckExists({
          db: this.db,
          context: v.context,
          load: 'header',
          revision: v.input.revision
        })
      ),
      Result.andThrough(async v => {
        let deletedIds: string[] = await deleteMergeDrafts({
          db: this.db,
          snapshots: [
            {
              mergeDraftFullId: v.context.mergeDraftFullId,
              revision: v.input.revision
            }
          ]
        });

        return deletedIds.length > 0
          ? Result.succeed()
          : Result.fail<BackendMergeDraftSupersededError>({
              code: 'BACKEND_MERGE_DRAFT_SUPERSEDED'
            });
      }),
      Result.map((v): ToBackendDiscardMergeDraftOutput => ({}))
    );
  }
}
