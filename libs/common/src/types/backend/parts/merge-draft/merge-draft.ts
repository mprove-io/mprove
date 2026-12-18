import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeDraftData,
  zMergeDraftData
} from '#common/types/disk/parts/repo/merge-draft-data';

export type MergeDraft = {
  revision: string;
  data: MergeDraftData;
};

export const zMergeDraft = z.object({
  revision: z.string(),
  data: zMergeDraftData
});

assertTypesEqual<MergeDraft, z.infer<typeof zMergeDraft>>({ value: true });
