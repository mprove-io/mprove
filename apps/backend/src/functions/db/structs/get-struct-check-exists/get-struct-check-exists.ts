import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { and, eq } from 'drizzle-orm';
import type { BackendConfig } from '#backend/config/backend-config';
import type { StructTab } from '#backend/drizzle/postgres/tables/structs';
import { structsTable } from '#backend/drizzle/postgres/tables/structs';
import { getEmptyStruct } from '#backend/functions/db/structs/get-empty-struct/get-empty-struct';
import type { DbService } from '#backend/services/db/db.service';
import { EMPTY_STRUCT_ID } from '#common/constants/top';
import type { GetStructCheckExistsError } from '#common/types/backend/function-errors/get-struct-check-exists-error';

export async function getStructCheckExists(item: {
  structId: string;
  projectId: string;
  isGetEmptyStructOnError?: boolean;
  cs: ConfigService<BackendConfig>;
  db: DbService;
}): Result.ResultAsync<StructTab, GetStructCheckExistsError> {
  let { structId, projectId, isGetEmptyStructOnError, cs, db } = item;

  let emptyStruct: StructTab = getEmptyStruct({
    structId: structId,
    projectId: projectId,
    cs: cs
  });

  if (structId === EMPTY_STRUCT_ID) {
    return Result.succeed(emptyStruct);
  }

  return db.structs
    .findFirstCheckExists({
      where: and(
        eq(structsTable.structId, structId),
        eq(structsTable.projectId, projectId)
      )
    })
    .then(structResult =>
      Result.isFailure(structResult) &&
      structResult.error.code === 'BACKEND_STRUCT_DOES_NOT_EXIST' &&
      isGetEmptyStructOnError === true
        ? Result.succeed(emptyStruct)
        : structResult
    );
}
