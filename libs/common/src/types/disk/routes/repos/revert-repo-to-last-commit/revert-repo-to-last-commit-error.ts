import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskCheckRestoreOrgProjectRepoBranchError,
  zDiskCheckRestoreOrgProjectRepoBranchError
} from '#common/types/disk/function-errors/disk-check-restore-org-project-repo-branch-error';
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
  type DiskRevertRepoToLastCommitError,
  zDiskRevertRepoToLastCommitError
} from '#common/types/disk/function-errors/disk-revert-repo-to-last-commit-error';

export type ToDiskRevertRepoToLastCommitError =
  | DiskCheckRestoreOrgProjectRepoBranchError
  | DiskCheckoutBranchError
  | DiskRevertRepoToLastCommitError
  | DiskGetRepoStatusError
  | DiskGetNodesAndFilesError;

export let zToDiskRevertRepoToLastCommitError = z.union([
  zDiskCheckRestoreOrgProjectRepoBranchError,
  zDiskCheckoutBranchError,
  zDiskRevertRepoToLastCommitError,
  zDiskGetRepoStatusError,
  zDiskGetNodesAndFilesError
]);

assertTypesEqual<
  ToDiskRevertRepoToLastCommitError,
  z.infer<typeof zToDiskRevertRepoToLastCommitError>
>({ value: true });
