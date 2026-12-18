import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BmlError,
  zBmlError
} from '#common/types/blockml/diagnostics/bml-error';
import { type MergeEdit, zMergeEdit } from './merge-edit';

export type MergeVersion = {
  oid: string;
  mode: string;
  content?: string;
};

export type MergeFile = {
  path: string;
  target?: MergeVersion;
  source?: MergeVersion;
  initial?: MergeVersion;
  isConflict: boolean;
};

export type MergeDraftData = {
  target: string;
  source: string;
  branch: string;
  isRemote: boolean;
  isPull: boolean;
  files: MergeFile[];
  edits: MergeEdit[];
  revision: string;
  message: string;
  isStale: boolean;
  notice?: string;
  errors?: BmlError[];
};

const version = z
  .object({
    oid: z.string(),
    mode: z.string(),
    content: z.string().nullish()
  })
  .nullish();

export const zMergeDraftData = z.object({
  target: z.string(),
  source: z.string(),
  branch: z.string(),
  isRemote: z.boolean(),
  isPull: z.boolean(),
  files: z.array(
    z.object({
      path: z.string(),
      target: version,
      source: version,
      initial: version,
      isConflict: z.boolean()
    })
  ),
  edits: z.array(zMergeEdit),
  revision: z.string(),
  message: z.string(),
  isStale: z.boolean(),
  notice: z.string().nullish(),
  errors: z.array(zBmlError).nullish()
});

assertTypesEqual<MergeDraftData, z.infer<typeof zMergeDraftData>>({
  value: true
});
