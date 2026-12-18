import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskPublishRepoMergeError,
  zDiskPublishRepoMergeError
} from '#common/types/disk/function-errors/disk-publish-repo-merge-error';

export type ToDiskMergeRepoError = DiskPublishRepoMergeError;

export const zToDiskMergeRepoError = zDiskPublishRepoMergeError;

assertTypesEqual<ToDiskMergeRepoError, z.infer<typeof zToDiskMergeRepoError>>({
  value: true
});
