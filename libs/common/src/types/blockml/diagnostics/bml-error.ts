import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BmlErrorLine,
  zBmlErrorLine
} from '#common/types/blockml/diagnostics/bml-error-line';

export type BmlError = {
  title: string;
  message: string;
  lines: BmlErrorLine[];
};

export let zBmlError = z
  .object({
    title: z.string(),
    message: z.string(),
    lines: z.array(zBmlErrorLine)
  })
  .meta({ id: 'BmlError' });

assertTypesEqual<BmlError, z.infer<typeof zBmlError>>({ value: true });
