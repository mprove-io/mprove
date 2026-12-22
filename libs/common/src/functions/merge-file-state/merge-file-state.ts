import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';
import type { MergeVersion } from '#common/types/disk/parts/repo/merge-version';

export type MergeFileStateOutput = {
  version?: MergeVersion;
  isUnresolved: boolean;
};

export function mergeFileState(item: {
  file: MergeFile;
  edit?: MergeEdit;
}): MergeFileStateOutput {
  let { file, edit } = item;

  let base: MergeVersion = file.initial ?? file.target ?? file.source;

  let version: MergeVersion =
    edit?.choice === 'target'
      ? file.target
      : edit?.choice === 'source'
        ? file.source
        : edit?.content != null && base?.content != null
          ? { mode: base.mode, oid: '', content: edit.content }
          : file.initial;

  let state: MergeFileStateOutput = {
    version: version,
    isUnresolved:
      edit?.choice === 'review' ||
      (!edit && file.isConflict) ||
      (edit?.choice === 'manual' &&
        (base?.content == null ||
          edit.content == null ||
          /^(?:<{7,}|>{7,})(?: |$)/m.test(edit.content)))
  };

  return state;
}
