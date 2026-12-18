import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  makeToDiskResponseSchema,
  type ToDiskResponseBase
} from '#common/types/disk/response/to-disk-response-base';
import {
  type ToDiskPreviewMergeError,
  zToDiskPreviewMergeError
} from './preview-merge-error';
import {
  type ToDiskPreviewMergeOutput,
  zToDiskPreviewMergeOutput
} from './preview-merge-output';

export type ToDiskPreviewMergeResponse = ToDiskResponseBase<
  'previewMerge',
  ToDiskPreviewMergeOutput,
  ToDiskPreviewMergeError
>;

export let zToDiskPreviewMergeResponse = makeToDiskResponseSchema({
  operation: 'previewMerge',
  output: zToDiskPreviewMergeOutput,
  error: zToDiskPreviewMergeError
});

assertTypesEqual<
  ToDiskPreviewMergeResponse,
  z.infer<typeof zToDiskPreviewMergeResponse>
>({ value: true });
