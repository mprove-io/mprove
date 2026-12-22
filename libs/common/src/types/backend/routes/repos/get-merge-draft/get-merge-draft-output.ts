import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftApi,
  zMergeDraftApi
} from '#common/types/backend/parts/merge-draft/merge-draft';

export type ToBackendGetMergeDraftOutput = { mergeDraft: MergeDraftApi };

export const zToBackendGetMergeDraftOutput = z
  .object({ mergeDraft: zMergeDraftApi })
  .meta({ id: 'ToBackendGetMergeDraftOutput' });

assertTypesEqual<
  ToBackendGetMergeDraftOutput,
  z.infer<typeof zToBackendGetMergeDraftOutput>
>({ value: true });
