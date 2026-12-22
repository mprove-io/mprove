import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeFile,
  zMergeFile
} from '#common/types/disk/parts/repo/merge-file';

export type ToDiskMergeSnapshotOutput = {
  files: MergeFile[];
  targetPaths: string[];
  sourceOnlyPaths: string[];
};

export const zToDiskMergeSnapshotOutput = z.object({
  files: z.array(zMergeFile),
  targetPaths: z.array(z.string()),
  sourceOnlyPaths: z.array(z.string())
});

assertTypesEqual<
  ToDiskMergeSnapshotOutput,
  z.infer<typeof zToDiskMergeSnapshotOutput>
>({ value: true });
