import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import { type MergeVersion, zMergeVersion } from './merge-version';

export type MergeFile = {
  path: string;
  target?: MergeVersion;
  source?: MergeVersion;
  initial?: MergeVersion;
  isConflict: boolean;
};

export const zMergeFile = z.object({
  path: z.string(),
  target: zMergeVersion.nullish(),
  source: zMergeVersion.nullish(),
  initial: zMergeVersion.nullish(),
  isConflict: z.boolean()
});

assertTypesEqual<MergeFile, z.infer<typeof zMergeFile>>({ value: true });
