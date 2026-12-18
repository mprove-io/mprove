import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendRefreshMergeDraftOutput,
  zToBackendRefreshMergeDraftOutput
} from '#common/types/backend/routes/repos/refresh-merge-draft/refresh-merge-draft-output';
import {
  type ToBackendRefreshMergeDraftError,
  zToBackendRefreshMergeDraftError
} from './refresh-merge-draft-error';

export type ToBackendRefreshMergeDraftResponse = ToBackendResponseBase<
  'refreshMergeDraft',
  ToBackendRefreshMergeDraftOutput,
  ToBackendRefreshMergeDraftError
>;

export let zToBackendRefreshMergeDraftResponse = makeToBackendResponseSchema({
  operation: 'refreshMergeDraft',
  output: zToBackendRefreshMergeDraftOutput,
  error: zToBackendRefreshMergeDraftError
}).meta({ id: 'ToBackendRefreshMergeDraftResponse' });

assertTypesEqual<
  ToBackendRefreshMergeDraftResponse,
  z.infer<typeof zToBackendRefreshMergeDraftResponse>
>({ value: true });
