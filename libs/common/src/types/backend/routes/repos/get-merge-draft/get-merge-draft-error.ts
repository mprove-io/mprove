import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendGetMergeDraftError = ToBackendMergeRepoError;

export const zToBackendGetMergeDraftError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendGetMergeDraftError,
  z.infer<typeof zToBackendGetMergeDraftError>
>({ value: true });
