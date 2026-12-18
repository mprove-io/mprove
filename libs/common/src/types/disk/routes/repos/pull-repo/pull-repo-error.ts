import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToDiskMergeRepoError,
  zToDiskMergeRepoError
} from '../merge-repo/merge-repo-error';

export type ToDiskPullRepoError = ToDiskMergeRepoError;

export const zToDiskPullRepoError = zToDiskMergeRepoError;

assertTypesEqual<ToDiskPullRepoError, z.infer<typeof zToDiskPullRepoError>>({
  value: true
});
