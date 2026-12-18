import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendDiscardMergeDraftError = ToBackendMergeRepoError;

export const zToBackendDiscardMergeDraftError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendDiscardMergeDraftError,
  z.infer<typeof zToBackendDiscardMergeDraftError>
>({ value: true });
