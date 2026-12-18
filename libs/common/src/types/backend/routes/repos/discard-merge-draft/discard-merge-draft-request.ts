import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendDiscardMergeDraftRequest = {
  operation: 'discardMergeDraft';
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

export let zToBackendDiscardMergeDraftRequest = z
  .strictObject({
    operation: z.literal('discardMergeDraft'),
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
      .meta({ id: 'ToBackendDiscardMergeDraftInput' })
  })
  .meta({ id: 'ToBackendDiscardMergeDraftRequest' });

assertTypesEqual<
  ToBackendDiscardMergeDraftRequest,
  z.infer<typeof zToBackendDiscardMergeDraftRequest>
>({ value: true });
