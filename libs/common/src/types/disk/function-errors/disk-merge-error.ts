import type { DiskMergeDraftClosedError } from '#common/types/disk/errors/disk-merge-draft-closed-error';
import type { DiskCheckoutBranchError } from '#common/types/disk/function-errors/disk-checkout-branch-error';

export type DiskMergeError =
  | DiskCheckoutBranchError
  | DiskMergeDraftClosedError;
