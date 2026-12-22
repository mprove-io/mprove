import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import type { Extend } from '#common/types/extend';
import {
  type ToBackendGetMergeDraftRequest,
  zToBackendGetMergeDraftRequest
} from '../get-merge-draft/get-merge-draft-request';

export type ToBackendGetMergeDraftFileRequest = {
  operation: 'getMergeDraftFile';
  traceId: string;
  idempotencyKey: string;
  input: Extend<
    ToBackendGetMergeDraftRequest['input'],
    {
      revision: string;
      path: string;
    }
  >;
};

export const zToBackendGetMergeDraftFileRequest = z
  .strictObject({
    operation: z.literal('getMergeDraftFile'),
    traceId: z.string(),
    idempotencyKey: z.string(),
    input: zToBackendGetMergeDraftRequest.shape.input
      .extend({
        revision: z.string().min(1),
        path: z.string().min(1)
      })
      .meta({ id: 'ToBackendGetMergeDraftFileInput' })
  })
  .meta({ id: 'ToBackendGetMergeDraftFileRequest' });

assertTypesEqual<
  ToBackendGetMergeDraftFileRequest,
  z.infer<typeof zToBackendGetMergeDraftFileRequest>
>({ value: true });
