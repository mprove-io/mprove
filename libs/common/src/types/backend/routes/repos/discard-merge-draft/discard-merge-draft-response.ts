import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendDiscardMergeDraftOutput,
  zToBackendDiscardMergeDraftOutput
} from '#common/types/backend/routes/repos/discard-merge-draft/discard-merge-draft-output';
import {
  type ToBackendDiscardMergeDraftError,
  zToBackendDiscardMergeDraftError
} from './discard-merge-draft-error';

export type ToBackendDiscardMergeDraftResponse = ToBackendResponseBase<
  'discardMergeDraft',
  ToBackendDiscardMergeDraftOutput,
  ToBackendDiscardMergeDraftError
>;

export let zToBackendDiscardMergeDraftResponse = makeToBackendResponseSchema({
  operation: 'discardMergeDraft',
  output: zToBackendDiscardMergeDraftOutput,
  error: zToBackendDiscardMergeDraftError
}).meta({ id: 'ToBackendDiscardMergeDraftResponse' });

assertTypesEqual<
  ToBackendDiscardMergeDraftResponse,
  z.infer<typeof zToBackendDiscardMergeDraftResponse>
>({ value: true });
