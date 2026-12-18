import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendValidateMergeDraftRequest = {
  operation: 'validateMergeDraft';
  traceId: string;
  idempotencyKey: string;
  input: {
    isPull: boolean;
    revision: string;
    projectId: string;
    repoId: string;
    branchId: string;
    envId: string;
    theirBranchId: string;
    isTheirBranchRemote: boolean;
  };
};

export let zToBackendValidateMergeDraftRequest = z
  .strictObject({
    operation: z.literal('validateMergeDraft'),
    traceId: z.string(),
    idempotencyKey: z.string(),
    input: z
      .strictObject({
        isPull: z.boolean(),
        revision: z.string().min(1),
        projectId: z.string(),
        repoId: z.string(),
        branchId: z.string(),
        envId: z.string(),
        theirBranchId: z.string(),
        isTheirBranchRemote: z.boolean()
      })
      .meta({ id: 'ToBackendValidateMergeDraftInput' })
  })
  .meta({ id: 'ToBackendValidateMergeDraftRequest' });

assertTypesEqual<
  ToBackendValidateMergeDraftRequest,
  z.infer<typeof zToBackendValidateMergeDraftRequest>
>({ value: true });
