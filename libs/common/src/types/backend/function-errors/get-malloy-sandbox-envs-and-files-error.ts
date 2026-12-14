import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type GetSandboxConnectionsError,
  zGetSandboxConnectionsError
} from '#common/types/backend/function-errors/get-sandbox-connections-error';

export type GetMalloySandboxEnvsAndFilesError = GetSandboxConnectionsError;

export let zGetMalloySandboxEnvsAndFilesError = zGetSandboxConnectionsError;

assertTypesEqual<
  GetMalloySandboxEnvsAndFilesError,
  z.infer<typeof zGetMalloySandboxEnvsAndFilesError>
>({ value: true });
