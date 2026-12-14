import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DbConnectionsFindManyError,
  zDbConnectionsFindManyError
} from '#common/types/backend/function-errors/db/connections/db-connections-find-many-error';
import {
  type GetApiEnvsError,
  zGetApiEnvsError
} from '#common/types/backend/function-errors/get-api-envs-error';

export type GetSandboxConnectionsError =
  | GetApiEnvsError
  | DbConnectionsFindManyError;

export let zGetSandboxConnectionsError = z.union([
  zGetApiEnvsError,
  zDbConnectionsFindManyError
]);

assertTypesEqual<
  GetSandboxConnectionsError,
  z.infer<typeof zGetSandboxConnectionsError>
>({ value: true });
