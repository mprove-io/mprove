import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskFileChange,
  zDiskFileChange
} from '#common/types/disk/parts/file/disk-file-change';
import {
  type RepoError,
  zRepoError
} from '#common/types/disk/parts/repo/repo-error';
import {
  type RepoStatus,
  zRepoStatus
} from '#common/types/disk/parts/repo/repo-status';

export type DiskItemStatus = {
  repoStatus: RepoStatus;
  repoError?: RepoError;
  currentBranch: string;
  changesToCommit: DiskFileChange[];
  changesToPush: DiskFileChange[];
};

export let zDiskItemStatus = z.object({
  repoStatus: zRepoStatus,
  repoError: zRepoError.nullish(),
  currentBranch: z.string(),
  changesToCommit: z.array(zDiskFileChange),
  changesToPush: z.array(zDiskFileChange)
});

assertTypesEqual<DiskItemStatus, z.infer<typeof zDiskItemStatus>>({
  value: true
});
