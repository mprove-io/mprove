import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeEdit,
  zMergeEdit
} from '#common/types/disk/parts/repo/merge-edit';

export type ToBackendSaveMergeDraftRequest = {
  operation: 'saveMergeDraft';
  traceId: string;
  idempotencyKey: string;
  input: {
    isPull: boolean;
    revision: string;
    edit?: MergeEdit;
    clearPath?: string;
    resetAll?: boolean;
    message: string;
    projectId: string;
    repoId: string;
    branchId: string;
    envId: string;
    theirBranchId: string;
    isTheirBranchRemote: boolean;
  };
};

export let zToBackendSaveMergeDraftRequest = z
  .strictObject({
    operation: z.literal('saveMergeDraft'),
    traceId: z.string(),
    idempotencyKey: z.string(),
    input: z
      .strictObject({
        isPull: z.boolean(),
        revision: z.string().min(1),
        edit: zMergeEdit.nullish(),
        clearPath: z.string().min(1).nullish(),
        resetAll: z.boolean().nullish(),
        message: z.string().max(4096),
        projectId: z.string(),
        repoId: z.string(),
        branchId: z.string(),
        envId: z.string(),
        theirBranchId: z.string(),
        isTheirBranchRemote: z.boolean()
      })
      .meta({ id: 'ToBackendSaveMergeDraftInput' })
  })
  .meta({ id: 'ToBackendSaveMergeDraftRequest' });

assertTypesEqual<
  ToBackendSaveMergeDraftRequest,
  z.infer<typeof zToBackendSaveMergeDraftRequest>
>({ value: true });
