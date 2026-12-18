import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskCatalogFile,
  zDiskCatalogFile
} from '#common/types/disk/parts/catalog/disk-catalog-file';
import { type Repo, zRepo } from '#common/types/disk/parts/repo/repo';
import {
  type ToDiskPreviewMergeOutput,
  zToDiskPreviewMergeOutput
} from '../preview-merge/preview-merge-output';

export type ToDiskMergeRepoOutput =
  | ToDiskPreviewMergeOutput
  | {
      kind: 'completed';
      integratedSources: string[];
      repo: Repo;
      files: DiskCatalogFile[];
      mproveDir: string;
    };

export const zToDiskMergeRepoOutput = z
  .discriminatedUnion('kind', [
    zToDiskPreviewMergeOutput,
    z.object({
      kind: z.literal('completed'),
      integratedSources: z.array(z.string()),
      repo: zRepo,
      files: z.array(zDiskCatalogFile),
      mproveDir: z.string()
    })
  ])
  .meta({ id: 'ToDiskMergeRepoOutput' });

assertTypesEqual<ToDiskMergeRepoOutput, z.infer<typeof zToDiskMergeRepoOutput>>(
  { value: true }
);
