import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type RepoStatus,
  zRepoStatus
} from '#common/types/disk/parts/repo/repo-status';

export type ToBackendGetDevRepoStatusOutput = {
  currentBranchId?: string;
  repoStatus?: RepoStatus;
  changesToCommitCount?: number;
};

export const zToBackendGetDevRepoStatusOutput = z
  .object({
    currentBranchId: z.string().nullish(),
    repoStatus: zRepoStatus.nullish(),
    changesToCommitCount: z.number().int().nonnegative().nullish()
  })
  .meta({ id: 'ToBackendGetDevRepoStatusOutput' });

assertTypesEqual<
  ToBackendGetDevRepoStatusOutput,
  z.infer<typeof zToBackendGetDevRepoStatusOutput>
>({ value: true });
