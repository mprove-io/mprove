import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskMergeDraftClosedError,
  zDiskMergeDraftClosedError
} from '#common/types/disk/errors/disk-merge-draft-closed-error';
import {
  makeToDiskResponseSchema,
  type ToDiskResponseBase
} from '#common/types/disk/response/to-disk-response-base';
import {
  type ToDiskMergeSnapshotOutput,
  zToDiskMergeSnapshotOutput
} from './merge-snapshot-output';

export type ToDiskMergeSnapshotResponse = ToDiskResponseBase<
  'mergeSnapshot',
  ToDiskMergeSnapshotOutput,
  DiskMergeDraftClosedError
>;

export const zToDiskMergeSnapshotResponse = makeToDiskResponseSchema({
  operation: 'mergeSnapshot',
  output: zToDiskMergeSnapshotOutput,
  error: zDiskMergeDraftClosedError
});

assertTypesEqual<
  ToDiskMergeSnapshotResponse,
  z.infer<typeof zToDiskMergeSnapshotResponse>
>({ value: true });
