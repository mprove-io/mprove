import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export const mergeDraftCloseReasonValues = [
  'sourceMissing',
  'targetMissing',
  'bothMissing',
  'sourceHistoryMismatch',
  'targetHistoryMismatch',
  'bothHistoriesMismatch',
  'snapshotMissing',
  'integrated'
] as const;

export type MergeDraftCloseReason =
  (typeof mergeDraftCloseReasonValues)[number];

export const zMergeDraftCloseReason = z.enum(mergeDraftCloseReasonValues);

assertTypesEqual<MergeDraftCloseReason, z.infer<typeof zMergeDraftCloseReason>>(
  {
    value: true
  }
);
