import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendRefreshMergeDraftRequest = {
  operation: 'refreshMergeDraft';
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

export let zToBackendRefreshMergeDraftRequest = z
  .strictObject({
    operation: z.literal('refreshMergeDraft'),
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
      .meta({ id: 'ToBackendRefreshMergeDraftInput' })
  })
  .meta({ id: 'ToBackendRefreshMergeDraftRequest' });

assertTypesEqual<
  ToBackendRefreshMergeDraftRequest,
  z.infer<typeof zToBackendRefreshMergeDraftRequest>
>({ value: true });
