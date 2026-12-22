import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftApi,
  zMergeDraftApi
} from '#common/types/backend/parts/merge-draft/merge-draft';
import {
  type StructX,
  zStructX
} from '#common/types/backend/parts/struct/struct-x';
import { type Repo, zRepo } from '#common/types/disk/parts/repo/repo';

export type ToBackendMergeRepoOutput =
  | { isPreview: true; mergeDraft: MergeDraftApi }
  | { isPreview: false; repo: Repo; struct: StructX; needValidate: boolean };

export const zToBackendMergeRepoOutput = z
  .discriminatedUnion('isPreview', [
    z.object({ isPreview: z.literal(true), mergeDraft: zMergeDraftApi }),
    z.object({
      isPreview: z.literal(false),
      repo: zRepo,
      struct: zStructX,
      needValidate: z.boolean()
    })
  ])
  .meta({ id: 'ToBackendMergeRepoOutput' });

assertTypesEqual<
  ToBackendMergeRepoOutput,
  z.infer<typeof zToBackendMergeRepoOutput>
>({ value: true });
