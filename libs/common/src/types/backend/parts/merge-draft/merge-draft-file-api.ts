import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeChoice,
  mergeChoiceValues
} from '#common/types/disk/parts/repo/merge-edit';

export type MergeDraftFileApi = {
  path: string;
  isConflict: boolean;
  isInitialChange: boolean;
  isChanged: boolean;
  isUnresolved: boolean;
  hasInitial: boolean;
  hasTarget: boolean;
  choice?: MergeChoice;
};

export const zMergeDraftFileApi = z.object({
  path: z.string(),
  isConflict: z.boolean(),
  isInitialChange: z.boolean(),
  isChanged: z.boolean(),
  isUnresolved: z.boolean(),
  hasInitial: z.boolean(),
  hasTarget: z.boolean(),
  choice: z.enum(mergeChoiceValues).nullish()
});

assertTypesEqual<MergeDraftFileApi, z.infer<typeof zMergeDraftFileApi>>({
  value: true
});
