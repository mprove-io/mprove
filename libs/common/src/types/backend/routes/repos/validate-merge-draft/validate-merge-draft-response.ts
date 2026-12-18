import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendValidateMergeDraftOutput,
  zToBackendValidateMergeDraftOutput
} from '#common/types/backend/routes/repos/validate-merge-draft/validate-merge-draft-output';
import {
  type ToBackendValidateMergeDraftError,
  zToBackendValidateMergeDraftError
} from './validate-merge-draft-error';

export type ToBackendValidateMergeDraftResponse = ToBackendResponseBase<
  'validateMergeDraft',
  ToBackendValidateMergeDraftOutput,
  ToBackendValidateMergeDraftError
>;

export let zToBackendValidateMergeDraftResponse = makeToBackendResponseSchema({
  operation: 'validateMergeDraft',
  output: zToBackendValidateMergeDraftOutput,
  error: zToBackendValidateMergeDraftError
}).meta({ id: 'ToBackendValidateMergeDraftResponse' });

assertTypesEqual<
  ToBackendValidateMergeDraftResponse,
  z.infer<typeof zToBackendValidateMergeDraftResponse>
>({ value: true });
