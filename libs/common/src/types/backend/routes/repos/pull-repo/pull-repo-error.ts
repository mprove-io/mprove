import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendPullRepoError = ToBackendMergeRepoError;

export const zToBackendPullRepoError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendPullRepoError,
  z.infer<typeof zToBackendPullRepoError>
>({ value: true });
