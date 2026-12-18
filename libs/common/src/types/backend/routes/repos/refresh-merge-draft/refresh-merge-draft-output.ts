import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftData,
  zMergeDraftData
} from '#common/types/disk/parts/repo/merge-draft-data';

export type ToBackendRefreshMergeDraftOutput =
  | { isIntegrated: true }
  | { isIntegrated: false; mergeDraft: MergeDraftData };

export const zToBackendRefreshMergeDraftOutput = z
  .discriminatedUnion('isIntegrated', [
    z.object({ isIntegrated: z.literal(true) }),
    z.object({ isIntegrated: z.literal(false), mergeDraft: zMergeDraftData })
  ])
  .meta({ id: 'ToBackendRefreshMergeDraftOutput' });

assertTypesEqual<
  ToBackendRefreshMergeDraftOutput,
  z.infer<typeof zToBackendRefreshMergeDraftOutput>
>({ value: true });
