import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendCommitMergeDraftError = ToBackendMergeRepoError;

export const zToBackendCommitMergeDraftError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendCommitMergeDraftError,
  z.infer<typeof zToBackendCommitMergeDraftError>
>({ value: true });
