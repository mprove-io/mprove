import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendRefreshMergeDraftRequest } from '#common/types/backend/routes/repos/refresh-merge-draft/refresh-merge-draft-request';
import { zToBackendRefreshMergeDraftResponse } from '#common/types/backend/routes/repos/refresh-merge-draft/refresh-merge-draft-response';

export class ToBackendRefreshMergeDraftRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendRefreshMergeDraftRequest })
) {}

export class ToBackendRefreshMergeDraftResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendRefreshMergeDraftResponse
  }
) {}
