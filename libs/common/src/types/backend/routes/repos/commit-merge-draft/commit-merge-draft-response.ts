import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToBackendResponseSchema,
  type ToBackendResponseBase
} from '#common/types/backend/response/to-backend-response-base';
import {
  type ToBackendCommitMergeDraftOutput,
  zToBackendCommitMergeDraftOutput
} from '#common/types/backend/routes/repos/commit-merge-draft/commit-merge-draft-output';
import {
  type ToBackendCommitMergeDraftError,
  zToBackendCommitMergeDraftError
} from './commit-merge-draft-error';

export type ToBackendCommitMergeDraftResponse = ToBackendResponseBase<
  'commitMergeDraft',
  ToBackendCommitMergeDraftOutput,
  ToBackendCommitMergeDraftError
>;

export let zToBackendCommitMergeDraftResponse = makeToBackendResponseSchema({
  operation: 'commitMergeDraft',
  output: zToBackendCommitMergeDraftOutput,
  error: zToBackendCommitMergeDraftError
}).meta({ id: 'ToBackendCommitMergeDraftResponse' });

assertTypesEqual<
  ToBackendCommitMergeDraftResponse,
  z.infer<typeof zToBackendCommitMergeDraftResponse>
>({ value: true });
