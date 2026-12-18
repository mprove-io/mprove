import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToDiskMergeRepoError,
  zToDiskMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToDiskCommitMergeError = ToDiskMergeRepoError;

export const zToDiskCommitMergeError = zToDiskMergeRepoError;

assertTypesEqual<
  ToDiskCommitMergeError,
  z.infer<typeof zToDiskCommitMergeError>
>({ value: true });
