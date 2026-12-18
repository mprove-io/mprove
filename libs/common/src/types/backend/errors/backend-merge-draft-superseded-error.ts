import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type BackendMergeDraftSupersededError = {
  code: 'BACKEND_MERGE_DRAFT_SUPERSEDED';
};

export const zBackendMergeDraftSupersededError = z.object({
  code: z.literal('BACKEND_MERGE_DRAFT_SUPERSEDED')
});

assertTypesEqual<
  BackendMergeDraftSupersededError,
  z.infer<typeof zBackendMergeDraftSupersededError>
>({ value: true });
