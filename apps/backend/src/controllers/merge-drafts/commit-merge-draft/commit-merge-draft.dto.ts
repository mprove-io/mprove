import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendCommitMergeDraftRequest } from '#common/types/backend/routes/repos/commit-merge-draft/commit-merge-draft-request';
import { zToBackendCommitMergeDraftResponse } from '#common/types/backend/routes/repos/commit-merge-draft/commit-merge-draft-response';

export class ToBackendCommitMergeDraftRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendCommitMergeDraftRequest })
) {}

export class ToBackendCommitMergeDraftResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendCommitMergeDraftResponse
  }
) {}
