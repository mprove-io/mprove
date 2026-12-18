import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendRefreshMergeDraftError = ToBackendMergeRepoError;

export const zToBackendRefreshMergeDraftError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendRefreshMergeDraftError,
  z.infer<typeof zToBackendRefreshMergeDraftError>
>({ value: true });
