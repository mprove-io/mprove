import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type BackendMergeDraftDoesNotExistError = {
  code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST';
};

export const zBackendMergeDraftDoesNotExistError = z.object({
  code: z.literal('BACKEND_MERGE_DRAFT_DOES_NOT_EXIST')
});

assertTypesEqual<
  BackendMergeDraftDoesNotExistError,
  z.infer<typeof zBackendMergeDraftDoesNotExistError>
>({ value: true });
