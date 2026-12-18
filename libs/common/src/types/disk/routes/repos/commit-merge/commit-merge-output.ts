import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToDiskMergeRepoOutput,
  zToDiskMergeRepoOutput
} from '../merge-repo/merge-repo-output';

export type ToDiskCommitMergeOutput = ToDiskMergeRepoOutput;

export const zToDiskCommitMergeOutput = zToDiskMergeRepoOutput.meta({
  id: 'ToDiskCommitMergeOutput'
});

assertTypesEqual<
  ToDiskCommitMergeOutput,
  z.infer<typeof zToDiskCommitMergeOutput>
>({ value: true });
