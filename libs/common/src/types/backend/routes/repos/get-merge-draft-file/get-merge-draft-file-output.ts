import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type MergeEdit,
  zMergeEdit
} from '#common/types/disk/parts/repo/merge-edit';
import {
  type MergeFile,
  zMergeFile
} from '#common/types/disk/parts/repo/merge-file';

export type ToBackendGetMergeDraftFileOutput = {
  file: MergeFile;
  edit?: MergeEdit;
};

export const zToBackendGetMergeDraftFileOutput = z
  .object({ file: zMergeFile, edit: zMergeEdit.nullish() })
  .meta({ id: 'ToBackendGetMergeDraftFileOutput' });

assertTypesEqual<
  ToBackendGetMergeDraftFileOutput,
  z.infer<typeof zToBackendGetMergeDraftFileOutput>
>({ value: true });
