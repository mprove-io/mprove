import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendGetDevRepoStatusRequest = {
  operation: 'getDevRepoStatus';
  traceId: string;
  idempotencyKey: string;
  input: {
    projectId: string;
  };
};

export const zToBackendGetDevRepoStatusRequest = z
  .strictObject({
    operation: z.literal('getDevRepoStatus'),
    traceId: z.string(),
    idempotencyKey: z.string(),
    input: z
      .object({
        projectId: z.string()
      })
      .meta({ id: 'ToBackendGetDevRepoStatusInput' })
  })
  .meta({ id: 'ToBackendGetDevRepoStatusRequest' });

assertTypesEqual<
  ToBackendGetDevRepoStatusRequest,
  z.infer<typeof zToBackendGetDevRepoStatusRequest>
>({ value: true });
