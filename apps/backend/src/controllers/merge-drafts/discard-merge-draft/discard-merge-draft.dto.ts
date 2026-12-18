import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendDiscardMergeDraftRequest } from '#common/types/backend/routes/repos/discard-merge-draft/discard-merge-draft-request';
import { zToBackendDiscardMergeDraftResponse } from '#common/types/backend/routes/repos/discard-merge-draft/discard-merge-draft-response';

export class ToBackendDiscardMergeDraftRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendDiscardMergeDraftRequest })
) {}

export class ToBackendDiscardMergeDraftResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendDiscardMergeDraftResponse
  }
) {}
