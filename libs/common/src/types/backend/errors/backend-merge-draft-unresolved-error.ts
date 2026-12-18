import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type BackendMergeDraftUnresolvedError = {
  code: 'BACKEND_MERGE_DRAFT_UNRESOLVED';
};

export const zBackendMergeDraftUnresolvedError = z.object({
  code: z.literal('BACKEND_MERGE_DRAFT_UNRESOLVED')
});

assertTypesEqual<
  BackendMergeDraftUnresolvedError,
  z.infer<typeof zBackendMergeDraftUnresolvedError>
>({ value: true });
