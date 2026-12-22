import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendGetMergeDraftFileRequest } from '#common/types/backend/routes/repos/get-merge-draft-file/get-merge-draft-file-request';
import { zToBackendGetMergeDraftFileResponse } from '#common/types/backend/routes/repos/get-merge-draft-file/get-merge-draft-file-response';

export class ToBackendGetMergeDraftFileRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendGetMergeDraftFileRequest })
) {}

export class ToBackendGetMergeDraftFileResponseDto extends createBackendResponseDto(
  {
    schema: zToBackendGetMergeDraftFileResponse
  }
) {}
