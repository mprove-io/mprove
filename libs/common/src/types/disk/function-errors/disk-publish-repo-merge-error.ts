import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskCheckoutBranchError,
  zDiskCheckoutBranchError
} from '#common/types/disk/function-errors/disk-checkout-branch-error';
import {
  type DiskGetNodesAndFilesError,
  zDiskGetNodesAndFilesError
} from '#common/types/disk/function-errors/disk-get-nodes-and-files-error';
import {
  type DiskGetRepoStatusError,
  zDiskGetRepoStatusError
} from '#common/types/disk/function-errors/disk-get-repo-status-error';
import {
  type DiskOpenMergeRepoError,
  zDiskOpenMergeRepoError
} from '#common/types/disk/function-errors/disk-open-merge-repo-error';

export type DiskPublishRepoMergeError =
  | DiskOpenMergeRepoError
  | DiskCheckoutBranchError
  | DiskGetRepoStatusError
  | DiskGetNodesAndFilesError;

export let zDiskPublishRepoMergeError = z.union([
  zDiskOpenMergeRepoError,
  zDiskCheckoutBranchError,
  zDiskGetRepoStatusError,
  zDiskGetNodesAndFilesError
]);

assertTypesEqual<
  DiskPublishRepoMergeError,
  z.infer<typeof zDiskPublishRepoMergeError>
>({
  value: true
});
