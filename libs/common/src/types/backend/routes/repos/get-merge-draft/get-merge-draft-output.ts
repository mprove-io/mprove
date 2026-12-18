import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftData,
  zMergeDraftData
} from '#common/types/disk/parts/repo/merge-draft-data';

export type ToBackendGetMergeDraftOutput = { mergeDraft: MergeDraftData };

export const zToBackendGetMergeDraftOutput = z
  .object({ mergeDraft: zMergeDraftData })
  .meta({ id: 'ToBackendGetMergeDraftOutput' });

assertTypesEqual<
  ToBackendGetMergeDraftOutput,
  z.infer<typeof zToBackendGetMergeDraftOutput>
>({ value: true });
