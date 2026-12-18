import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToDiskResponseSchema,
  type ToDiskResponseBase
} from '#common/types/disk/response/to-disk-response-base';
import {
  type ToDiskCommitMergeError,
  zToDiskCommitMergeError
} from './commit-merge-error';
import {
  type ToDiskCommitMergeOutput,
  zToDiskCommitMergeOutput
} from './commit-merge-output';

export type ToDiskCommitMergeResponse = ToDiskResponseBase<
  'commitMerge',
  ToDiskCommitMergeOutput,
  ToDiskCommitMergeError
>;

export let zToDiskCommitMergeResponse = makeToDiskResponseSchema({
  operation: 'commitMerge',
  output: zToDiskCommitMergeOutput,
  error: zToDiskCommitMergeError
});

assertTypesEqual<
  ToDiskCommitMergeResponse,
  z.infer<typeof zToDiskCommitMergeResponse>
>({ value: true });
