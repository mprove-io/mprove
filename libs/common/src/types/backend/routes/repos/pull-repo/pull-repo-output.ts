import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoOutput,
  zToBackendMergeRepoOutput
} from '../merge-repo/merge-repo-output';

export type ToBackendPullRepoOutput = ToBackendMergeRepoOutput;

export const zToBackendPullRepoOutput = zToBackendMergeRepoOutput.meta({
  id: 'ToBackendPullRepoOutput'
});

assertTypesEqual<
  ToBackendPullRepoOutput,
  z.infer<typeof zToBackendPullRepoOutput>
>({ value: true });
