import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendGetMergeDraftOutput,
  zToBackendGetMergeDraftOutput
} from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-output';
import {
  type ToBackendGetMergeDraftError,
  zToBackendGetMergeDraftError
} from './get-merge-draft-error';

export type ToBackendGetMergeDraftResponse = ToBackendResponseBase<
  'getMergeDraft',
  ToBackendGetMergeDraftOutput,
  ToBackendGetMergeDraftError
>;

export let zToBackendGetMergeDraftResponse = makeToBackendResponseSchema({
  operation: 'getMergeDraft',
  output: zToBackendGetMergeDraftOutput,
  error: zToBackendGetMergeDraftError
}).meta({ id: 'ToBackendGetMergeDraftResponse' });

assertTypesEqual<
  ToBackendGetMergeDraftResponse,
  z.infer<typeof zToBackendGetMergeDraftResponse>
>({ value: true });
