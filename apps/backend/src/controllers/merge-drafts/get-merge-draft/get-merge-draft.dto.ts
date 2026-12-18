import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendGetMergeDraftRequest } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-request';
import { zToBackendGetMergeDraftResponse } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-response';

export class ToBackendGetMergeDraftRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendGetMergeDraftRequest })
) {}

export class ToBackendGetMergeDraftResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendGetMergeDraftResponse
  }
) {}
