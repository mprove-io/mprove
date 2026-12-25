import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type RevertTarget =
  | { type: 'repo' }
  | { type: 'file'; filePath: string };

const schema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('repo') }),
  z.strictObject({ type: z.literal('file'), filePath: z.string().min(1) })
]);

assertTypesEqual<RevertTarget, z.infer<typeof schema>>({ value: true });

// Keep the union required in enclosing objects with strictNullChecks disabled.
export const zRevertTarget: z.ZodType<RevertTarget> = schema;
