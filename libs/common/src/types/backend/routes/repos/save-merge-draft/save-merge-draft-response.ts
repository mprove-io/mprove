import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendSaveMergeDraftOutput,
  zToBackendSaveMergeDraftOutput
} from '#common/types/backend/routes/repos/save-merge-draft/save-merge-draft-output';
import {
  type ToBackendSaveMergeDraftError,
  zToBackendSaveMergeDraftError
} from './save-merge-draft-error';

export type ToBackendSaveMergeDraftResponse = ToBackendResponseBase<
  'saveMergeDraft',
  ToBackendSaveMergeDraftOutput,
  ToBackendSaveMergeDraftError
>;

export let zToBackendSaveMergeDraftResponse = makeToBackendResponseSchema({
  operation: 'saveMergeDraft',
  output: zToBackendSaveMergeDraftOutput,
  error: zToBackendSaveMergeDraftError
}).meta({ id: 'ToBackendSaveMergeDraftResponse' });

assertTypesEqual<
  ToBackendSaveMergeDraftResponse,
  z.infer<typeof zToBackendSaveMergeDraftResponse>
>({ value: true });
