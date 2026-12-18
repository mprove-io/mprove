import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendValidateMergeDraftError = ToBackendMergeRepoError;

export const zToBackendValidateMergeDraftError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendValidateMergeDraftError,
  z.infer<typeof zToBackendValidateMergeDraftError>
>({ value: true });
