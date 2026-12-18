import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type ToBackendSaveMergeDraftOutput = { revision: string };

export const zToBackendSaveMergeDraftOutput = z
  .object({ revision: z.string() })
  .meta({ id: 'ToBackendSaveMergeDraftOutput' });

assertTypesEqual<
  ToBackendSaveMergeDraftOutput,
  z.infer<typeof zToBackendSaveMergeDraftOutput>
>({ value: true });
