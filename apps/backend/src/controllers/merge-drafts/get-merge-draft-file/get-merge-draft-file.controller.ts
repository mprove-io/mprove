import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Result } from '@praha/byethrow';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type ToBackendGetMergeDraftFileRequestDto,
  ToBackendGetMergeDraftFileResponseDto
} from '#backend/controllers/merge-drafts/get-merge-draft-file/get-merge-draft-file.dto';
import { AttachUser } from '#backend/decorators/attach-user/attach-user.decorator';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { authorizeMerge } from '#backend/functions/merge/authorize-merge/authorize-merge';
import { getMergeDraftCheckExists } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { ThrottlerUserIdGuard } from '#backend/guards/throttler-user-id/throttler-user-id.guard';
import { DbService } from '#backend/services/db/db.service';
import { RpcService } from '#backend/services/rpc/rpc.service';
import { TabService } from '#backend/services/tab/tab.service';
import type { BackendResultForOperation } from '#backend/types/backend-result-for-operation';
import { THROTTLE_CUSTOM } from '#common/constants/top-backend';
import type { ToBackendRoute } from '#common/types/backend/request/to-backend-route';
import type { ToBackendGetMergeDraftFileOutput } from '#common/types/backend/routes/repos/get-merge-draft-file/get-merge-draft-file-output';

@ApiTags('MergeDrafts')
@UseGuards(ThrottlerUserIdGuard)
@Throttle(THROTTLE_CUSTOM)
@Controller()
export class GetMergeDraftFileController {
  constructor(
    private db: DbService,
    private rpcService: RpcService,
    private tabService: TabService,
    private cs: ConfigService<BackendConfig>
  ) {}

  @Post('api/ToBackendGetMergeDraftFile' satisfies ToBackendRoute)
  @ApiOperation({
    summary: 'GetMergeDraftFile',
    description: 'Load one file and its edit at a saved merge draft revision'
  })
  @ApiOkResponse({
    type: ToBackendGetMergeDraftFileResponseDto
  })
  async getMergeDraftFile(
    @AttachUser() user: UserTab,
    @Body() body: ToBackendGetMergeDraftFileRequestDto
  ): Promise<BackendResultForOperation<'getMergeDraftFile'>> {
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
        getMergeDraftCheckExists({
          db: this.db,
          rpcService: this.rpcService,
          tabService: this.tabService,
          context: v.context,
          revision: v.input.revision,
          path: v.input.path
        })
      ),
      Result.map(
        (v): ToBackendGetMergeDraftFileOutput => ({
          file: v.files[0],
          edit: v.edits[0]
        })
      )
    );
  }
}
