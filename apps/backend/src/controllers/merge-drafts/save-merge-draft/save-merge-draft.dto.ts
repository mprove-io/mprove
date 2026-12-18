import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendSaveMergeDraftRequest } from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-request';
import { zToBackendSaveMergeDraftResponse } from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-response';

export class ToBackendSaveMergeDraftRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendSaveMergeDraftRequest })
) {}

export class ToBackendSaveMergeDraftResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendSaveMergeDraftResponse
  }
) {}
