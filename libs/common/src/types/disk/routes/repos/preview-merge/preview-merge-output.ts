import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeFile,
  zMergeDraftData
} from '#common/types/disk/parts/repo/merge-draft-data';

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
    mergeDraft: zMergeDraftData.pick({
      target: true,
      source: true,
      files: true,
      message: true
    }),
    integratedSources: z.array(z.string())
  })
  .meta({ id: 'ToDiskPreviewMergeOutput' });

assertTypesEqual<
  ToDiskPreviewMergeOutput,
  z.infer<typeof zToDiskPreviewMergeOutput>
>({ value: true });
