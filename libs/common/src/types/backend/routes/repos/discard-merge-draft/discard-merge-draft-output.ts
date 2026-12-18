import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendDiscardMergeDraftOutput = Record<string, never>;

export const zToBackendDiscardMergeDraftOutput = z
  .record(z.string(), z.never())
  .meta({ id: 'ToBackendDiscardMergeDraftOutput' });

assertTypesEqual<
  ToBackendDiscardMergeDraftOutput,
  z.infer<typeof zToBackendDiscardMergeDraftOutput>
>({ value: true });
