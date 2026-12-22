import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskMergeDraftClosedError,
  zDiskMergeDraftClosedError
} from '#common/types/disk/errors/disk-merge-draft-closed-error';
import {
  type DiskTheirBranchIsNotExistError,
  zDiskTheirBranchIsNotExistError
} from '#common/types/disk/errors/disk-their-branch-is-not-exist-error';
import {
  type DiskCheckRestoreOrgProjectRepoBranchError,
  zDiskCheckRestoreOrgProjectRepoBranchError
} from '#common/types/disk/function-errors/disk-check-restore-org-project-repo-branch-error';

export type DiskOpenMergeRepoError =
  | DiskMergeDraftClosedError
  | DiskTheirBranchIsNotExistError
  | DiskCheckRestoreOrgProjectRepoBranchError;

export const zDiskOpenMergeRepoError = z.union([
  zDiskMergeDraftClosedError,
  zDiskTheirBranchIsNotExistError,
  zDiskCheckRestoreOrgProjectRepoBranchError
]);

assertTypesEqual<
  DiskOpenMergeRepoError,
  z.infer<typeof zDiskOpenMergeRepoError>
>({ value: true });
