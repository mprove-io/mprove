import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';

export function isMergeChange(item: { file: MergeFile }): boolean {
  let { file } = item;

  let isChanged: boolean =
    file.isConflict ||
    file.initial?.oid !== file.target?.oid ||
    file.initial?.mode !== file.target?.mode;

  return isChanged;
}
