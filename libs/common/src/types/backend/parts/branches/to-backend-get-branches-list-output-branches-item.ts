import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BranchValidationStatus,
  zBranchValidationStatus
} from '#common/types/backend/parts/branches/branch-validation-status';
import {
  type RepoType,
  zRepoType
} from '#common/types/disk/parts/repo/repo-type';

export type ToBackendGetBranchesListOutputBranchesItem = {
  repoId: string;
  repoType: RepoType;
  branchId: string;
  validationStatus?: BranchValidationStatus;
};

export let zToBackendGetBranchesListOutputBranchesItem = z
  .object({
    repoId: z.string(),
    repoType: zRepoType,
    branchId: z.string(),
    validationStatus: zBranchValidationStatus.nullish()
  })
  .meta({ id: 'ToBackendGetBranchesListOutputBranchesItem' });

assertTypesEqual<
  ToBackendGetBranchesListOutputBranchesItem,
  z.infer<typeof zToBackendGetBranchesListOutputBranchesItem>
>({ value: true });
