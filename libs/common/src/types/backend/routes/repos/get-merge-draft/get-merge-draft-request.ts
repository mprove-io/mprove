import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendGetMergeDraftRequest = {
  operation: 'getMergeDraft';
  traceId: string;
  idempotencyKey: string;
  input: {
    isPull: boolean;
    projectId: string;
    repoId: string;
    branchId: string;
    envId: string;
    theirBranchId: string;
    isTheirBranchRemote: boolean;
  };
};

export let zToBackendGetMergeDraftRequest = z
  .strictObject({
    operation: z.literal('getMergeDraft'),
    traceId: z.string(),
    idempotencyKey: z.string(),
    input: z
      .strictObject({
        isPull: z.boolean(),
        projectId: z.string(),
        repoId: z.string(),
        branchId: z.string(),
        envId: z.string(),
        theirBranchId: z.string(),
        isTheirBranchRemote: z.boolean()
      })
      .meta({ id: 'ToBackendGetMergeDraftInput' })
  })
  .meta({ id: 'ToBackendGetMergeDraftRequest' });

assertTypesEqual<
  ToBackendGetMergeDraftRequest,
  z.infer<typeof zToBackendGetMergeDraftRequest>
>({ value: true });
