import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendValidateMergeDraftRequest } from '#common/types/backend/routes/repos/validate-merge-draft/validate-merge-draft-request';
import { zToBackendValidateMergeDraftResponse } from '#common/types/backend/routes/repos/validate-merge-draft/validate-merge-draft-response';

export class ToBackendValidateMergeDraftRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendValidateMergeDraftRequest })
) {}

export class ToBackendValidateMergeDraftResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendValidateMergeDraftResponse
  }
) {}
