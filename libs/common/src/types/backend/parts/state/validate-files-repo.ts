import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type RepoStatus,
  zRepoStatus
} from '#common/types/disk/parts/repo/repo-status';

export type ValidateFilesRepo = {
  orgId: string;
  projectId: string;
  repoId: string;
  currentBranchId: string;
  repoStatus: RepoStatus;
};

export let zValidateFilesRepo = z
  .object({
    orgId: z.string(),
    projectId: z.string(),
    repoId: z.string(),
    currentBranchId: z.string(),
    repoStatus: zRepoStatus
  })
  .meta({ id: 'ValidateFilesRepo' });

assertTypesEqual<ValidateFilesRepo, z.infer<typeof zValidateFilesRepo>>({
  value: true
});
