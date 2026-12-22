import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftCloseReason,
  zMergeDraftCloseReason
} from '#common/types/disk/parts/repo/merge-draft-close-reason';

export type BackendMergeDraftDoesNotExistError = {
  code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST';
  reason?: MergeDraftCloseReason;
};

export const zBackendMergeDraftDoesNotExistError = z.object({
  code: z.literal('BACKEND_MERGE_DRAFT_DOES_NOT_EXIST'),
  reason: zMergeDraftCloseReason.nullish()
});

assertTypesEqual<
  BackendMergeDraftDoesNotExistError,
  z.infer<typeof zBackendMergeDraftDoesNotExistError>
>({ value: true });
