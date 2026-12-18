import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToDiskMergeRepoOutput,
  zToDiskMergeRepoOutput
} from '../merge-repo/merge-repo-output';

export type ToDiskPullRepoOutput = ToDiskMergeRepoOutput;

export const zToDiskPullRepoOutput = zToDiskMergeRepoOutput.meta({
  id: 'ToDiskPullRepoOutput'
});

assertTypesEqual<ToDiskPullRepoOutput, z.infer<typeof zToDiskPullRepoOutput>>({
  value: true
});
