import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ToBackendMergeRepoOutput,
  zToBackendMergeRepoOutput
} from '../merge-repo/merge-repo-output';

export type ToBackendCommitMergeDraftOutput = ToBackendMergeRepoOutput;

export const zToBackendCommitMergeDraftOutput = zToBackendMergeRepoOutput.meta({
  id: 'ToBackendCommitMergeDraftOutput'
});

assertTypesEqual<
  ToBackendCommitMergeDraftOutput,
  z.infer<typeof zToBackendCommitMergeDraftOutput>
>({ value: true });
