import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type RepoStatus,
  zRepoStatus
} from '#common/types/disk/parts/repo/repo-status';

export type ToBackendGetDevRepoStatusOutput = {
  repoStatus?: RepoStatus;
  changesToCommitCount?: number;
  conflictCount?: number;
};

export const zToBackendGetDevRepoStatusOutput = z
  .object({
    repoStatus: zRepoStatus.nullish(),
    changesToCommitCount: z.number().int().nonnegative().nullish(),
    conflictCount: z.number().int().nonnegative().nullish()
  })
  .meta({ id: 'ToBackendGetDevRepoStatusOutput' });

assertTypesEqual<
  ToBackendGetDevRepoStatusOutput,
  z.infer<typeof zToBackendGetDevRepoStatusOutput>
>({ value: true });
