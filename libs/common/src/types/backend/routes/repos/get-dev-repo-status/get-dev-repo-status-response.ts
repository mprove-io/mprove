import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendGetDevRepoStatusError,
  zToBackendGetDevRepoStatusError
} from './get-dev-repo-status-error';
import {
  type ToBackendGetDevRepoStatusOutput,
  zToBackendGetDevRepoStatusOutput
} from './get-dev-repo-status-output';

export type ToBackendGetDevRepoStatusResponse = ToBackendResponseBase<
  'getDevRepoStatus',
  ToBackendGetDevRepoStatusOutput,
  ToBackendGetDevRepoStatusError
>;

export const zToBackendGetDevRepoStatusResponse = makeToBackendResponseSchema({
  operation: 'getDevRepoStatus',
  output: zToBackendGetDevRepoStatusOutput,
  error: zToBackendGetDevRepoStatusError
}).meta({ id: 'ToBackendGetDevRepoStatusResponse' });

assertTypesEqual<
  ToBackendGetDevRepoStatusResponse,
  z.infer<typeof zToBackendGetDevRepoStatusResponse>
>({ value: true });
