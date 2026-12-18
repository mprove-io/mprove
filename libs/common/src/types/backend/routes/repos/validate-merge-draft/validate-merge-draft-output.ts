import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BmlError,
  zBmlError
} from '#common/types/blockml/diagnostics/bml-error';

export type ToBackendValidateMergeDraftOutput = {
  revision: string;
  errors: BmlError[];
};

export const zToBackendValidateMergeDraftOutput = z
  .object({ revision: z.string(), errors: z.array(zBmlError) })
  .meta({ id: 'ToBackendValidateMergeDraftOutput' });

assertTypesEqual<
  ToBackendValidateMergeDraftOutput,
  z.infer<typeof zToBackendValidateMergeDraftOutput>
>({ value: true });
