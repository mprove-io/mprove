import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoError,
  zToBackendMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToBackendSaveMergeDraftError = ToBackendMergeRepoError;

export const zToBackendSaveMergeDraftError = zToBackendMergeRepoError;

assertTypesEqual<
  ToBackendSaveMergeDraftError,
  z.infer<typeof zToBackendSaveMergeDraftError>
>({ value: true });
