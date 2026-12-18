import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskOpenMergeRepoError,
  zDiskOpenMergeRepoError
} from '#common/types/disk/function-errors/disk-open-merge-repo-error';

export type ToDiskPreviewMergeError = DiskOpenMergeRepoError;

export const zToDiskPreviewMergeError = zDiskOpenMergeRepoError;

assertTypesEqual<
  ToDiskPreviewMergeError,
  z.infer<typeof zToDiskPreviewMergeError>
>({ value: true });
