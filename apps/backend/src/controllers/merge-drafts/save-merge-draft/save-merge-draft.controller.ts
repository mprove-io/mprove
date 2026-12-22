import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendSaveMergeDraftRequestDto,
  ToBackendSaveMergeDraftResponseDto
} from '#backend/controllers/merge-drafts/save-merge-draft/save-merge-draft.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { writeMergeDraft } from '#backend/functions/db/merge-drafts/write-merge-draft/write-merge-draft';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import { TabService } from '#backend/services/tab/tab.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { makeId } from '#common/functions/make-id/make-id';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { BackendInvalidRequestError } from '#common/types/backend/errors/backend-invalid-request-error';
import type { BackendMergeDraftSupersededError } from '#common/types/backend/errors/backend-merge-draft-superseded-error';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendSaveMergeDraftOutput } from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-output';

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
      Result.bind('path', v =>
        Result.succeed(v.input.edit?.path ?? v.input.clearPath)
      ),
      Result.andThrough(v =>
        (v.input.edit && v.input.clearPath) ||
        (v.input.resetAll && isDefined(v.path))
          ? Result.fail<BackendInvalidRequestError>({
              code: 'BACKEND_INVALID_REQUEST',
              displayData: []
            })
          : Result.succeed()
      ),
      Result.bind('draft', v =>
        getMergeDraftCheckExists({
          db: this.db,
          rpcService: this.rpcService,
          tabService: this.tabService,
          context: v.context,
          load: 'header',
          path: v.path,
          revision: v.input.revision
        })
      ),
      Result.bind('nextRevision', v => Result.succeed(makeId())),
      Result.andThrough(async v => {
        let isSaved: boolean = await writeMergeDraft({
          db: this.db,
          mergeDraftFullId: v.context.mergeDraftFullId,
          change: {
            operation: 'update',
            revision: v.input.revision,
            values: {
              revision: v.nextRevision,
              message: v.input.message,
              errors: v.input.resetAll || isDefined(v.path) ? null : undefined
            },
            resetAll: v.input.resetAll,
            fileChange: isDefined(v.path)
              ? {
                  file: v.draft.files[0],
                  choice: v.input.edit?.choice,
                  content: v.input.edit?.content,
                  isUnresolved: mergeFileState({
                    file: v.draft.files[0],
                    edit: v.input.edit
                  }).isUnresolved
                }
              : undefined
          }
        });

        return isSaved
          ? Result.succeed()
          : Result.fail<BackendMergeDraftSupersededError>({
              code: 'BACKEND_MERGE_DRAFT_SUPERSEDED'
            });
      }),
      Result.map(
        (v): ToBackendSaveMergeDraftOutput => ({ revision: v.nextRevision })
      )
    );
  }
}
