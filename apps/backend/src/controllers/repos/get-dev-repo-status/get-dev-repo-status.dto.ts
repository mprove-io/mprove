import { createZodDto } from 'nestjs-zod';
import { createBackendResponseDto } from '#backend/functions/top/create-backend-response-dto/create-backend-response-dto';
import { zodStripCustom } from '#backend/functions/zod/zod-strip-custom/zod-strip-custom';
import { zToBackendGetDevRepoStatusRequest } from '#common/types/backend/routes/repos/get-dev-repo-status/get-dev-repo-status-request';
import { zToBackendGetDevRepoStatusResponse } from '#common/types/backend/routes/repos/get-dev-repo-status/get-dev-repo-status-response';

export class ToBackendGetDevRepoStatusRequestDto extends createZodDto(
  zodStripCustom({ schema: zToBackendGetDevRepoStatusRequest })
) {}

export class ToBackendGetDevRepoStatusResponseDto extends createBackendResponseDto(
  { schema: zToBackendGetDevRepoStatusResponse }
) {}
