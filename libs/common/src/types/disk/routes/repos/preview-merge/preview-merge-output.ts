import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeFile,
  zMergeFile
} from '#common/types/disk/parts/repo/merge-file';

export type ToDiskPreviewMergeOutput = {
  kind: 'preview';
  mergeDraft: {
    target: string;
    source: string;
    files: MergeFile[];
    message: string;
  };
  integratedSources: string[];
};

export const zToDiskPreviewMergeOutput = z
  .object({
    kind: z.literal('preview'),
    mergeDraft: z.object({
      target: z.string(),
      source: z.string(),
      files: z.array(zMergeFile),
      message: z.string()
    }),
    integratedSources: z.array(z.string())
  })
  .meta({ id: 'ToDiskPreviewMergeOutput' });

assertTypesEqual<
  ToDiskPreviewMergeOutput,
  z.infer<typeof zToDiskPreviewMergeOutput>
>({ value: true });
