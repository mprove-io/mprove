import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type MergeVersion = {
  oid: string;
  mode: string;
  content?: string;
};

export const zMergeVersion = z.object({
  oid: z.string(),
  mode: z.string(),
  content: z.string().nullish()
});

assertTypesEqual<MergeVersion, z.infer<typeof zMergeVersion>>({ value: true });
