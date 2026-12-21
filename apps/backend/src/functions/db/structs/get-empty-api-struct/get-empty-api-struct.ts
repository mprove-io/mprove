import type { ConfigService } from '@nestjs/config';
import type { BackendConfig } from '#backend/config/backend-config';
import { getEmptyStruct } from '#backend/functions/db/structs/get-empty-struct/get-empty-struct';
import { structTabToApi } from '#backend/functions/db/structs/struct-tab-to-api/struct-tab-to-api';
import { EMPTY_STRUCT_ID } from '#common/constants/top';
import type { StructX } from '#common/types/backend/parts/struct/struct-x';

export function getEmptyApiStruct(item: {
  projectId: string;
  cs: ConfigService<BackendConfig>;
}): StructX {
  let { projectId, cs } = item;

  let apiStruct: StructX = structTabToApi({
    struct: getEmptyStruct({
      structId: EMPTY_STRUCT_ID,
      projectId: projectId,
      cs: cs
    }),
    modelPartXs: []
  });

  return apiStruct;
}
