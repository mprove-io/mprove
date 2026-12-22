import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendGetMergeDraftError,
  zToBackendGetMergeDraftError
} from '../get-merge-draft/get-merge-draft-error';
import {
  type ToBackendGetMergeDraftFileOutput,
  zToBackendGetMergeDraftFileOutput
} from './get-merge-draft-file-output';

export type ToBackendGetMergeDraftFileResponse = ToBackendResponseBase<
  'getMergeDraftFile',
  ToBackendGetMergeDraftFileOutput,
  ToBackendGetMergeDraftError
>;

export const zToBackendGetMergeDraftFileResponse = makeToBackendResponseSchema({
  operation: 'getMergeDraftFile',
  output: zToBackendGetMergeDraftFileOutput,
  error: zToBackendGetMergeDraftError
}).meta({ id: 'ToBackendGetMergeDraftFileResponse' });

assertTypesEqual<
  ToBackendGetMergeDraftFileResponse,
  z.infer<typeof zToBackendGetMergeDraftFileResponse>
>({ value: true });
