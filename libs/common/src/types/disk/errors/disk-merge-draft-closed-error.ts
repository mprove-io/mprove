import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftCloseReason,
  zMergeDraftCloseReason
} from '#common/types/disk/parts/repo/merge-draft-close-reason';

export type DiskMergeDraftClosedError = {
  code: 'DISK_MERGE_DRAFT_CLOSED';
  reason: MergeDraftCloseReason;
};

export const zDiskMergeDraftClosedError = z.object({
  code: z.literal('DISK_MERGE_DRAFT_CLOSED'),
  reason: zMergeDraftCloseReason
});

assertTypesEqual<
  DiskMergeDraftClosedError,
  z.infer<typeof zDiskMergeDraftClosedError>
>({ value: true });
