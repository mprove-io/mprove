import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraft,
  zMergeDraft
} from '#common/types/backend/parts/merge-draft/merge-draft';

export type ToBackendGetMergeDraftOutput = { mergeDraft: MergeDraft };

export const zToBackendGetMergeDraftOutput = z
  .object({ mergeDraft: zMergeDraft })
  .meta({ id: 'ToBackendGetMergeDraftOutput' });

assertTypesEqual<
  ToBackendGetMergeDraftOutput,
  z.infer<typeof zToBackendGetMergeDraftOutput>
>({ value: true });
