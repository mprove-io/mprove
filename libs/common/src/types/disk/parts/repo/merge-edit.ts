import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export const mergeChoiceValues = [
  'target',
  'source',
  'manual',
  'review'
] as const;

export type MergeChoice = (typeof mergeChoiceValues)[number];

export type MergeEdit = {
  path: string;
  choice: MergeChoice;
  content?: string;
};

export const zMergeEdit = z.object({
  path: z.string(),
  choice: z.enum(mergeChoiceValues),
  content: z.string().nullish()
});

assertTypesEqual<MergeEdit, z.infer<typeof zMergeEdit>>({ value: true });
