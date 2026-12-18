import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraft,
  zMergeDraft
} from '#common/types/backend/parts/merge-draft/merge-draft';

export type ToBackendRefreshMergeDraftOutput =
  | { isIntegrated: true }
  | { isIntegrated: false; mergeDraft: MergeDraft };

export const zToBackendRefreshMergeDraftOutput = z
  .discriminatedUnion('isIntegrated', [
    z.object({ isIntegrated: z.literal(true) }),
    z.object({ isIntegrated: z.literal(false), mergeDraft: zMergeDraft })
  ])
  .meta({ id: 'ToBackendRefreshMergeDraftOutput' });

assertTypesEqual<
  ToBackendRefreshMergeDraftOutput,
  z.infer<typeof zToBackendRefreshMergeDraftOutput>
>({ value: true });
