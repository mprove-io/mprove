import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BmlError,
  zBmlError
} from '#common/types/blockml/diagnostics/bml-error';
import {
  type MergeDraftFileApi,
  zMergeDraftFileApi
} from './merge-draft-file-api';

export type MergeDraftApi = {
  targetCommit: string;
  sourceCommit: string;
  sourceBranchId: string;
  isSourceRemote: boolean;
  revision: string;
  isPull: boolean;
  isStale: boolean;
  message: string;
  notice?: string;
  files: MergeDraftFileApi[];
  errors?: BmlError[];
};

export const zMergeDraftApi = z.object({
  targetCommit: z.string(),
  sourceCommit: z.string(),
  sourceBranchId: z.string(),
  isSourceRemote: z.boolean(),
  revision: z.string(),
  isPull: z.boolean(),
  isStale: z.boolean(),
  message: z.string(),
  notice: z.string().nullish(),
  files: z.array(zMergeDraftFileApi),
  errors: z.array(zBmlError).nullish()
});

assertTypesEqual<MergeDraftApi, z.infer<typeof zMergeDraftApi>>({
  value: true
});
