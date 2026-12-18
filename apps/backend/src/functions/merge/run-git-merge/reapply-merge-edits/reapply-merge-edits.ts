import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type {
  MergeDraftData,
  MergeFile
} from '#common/types/disk/parts/repo/merge-draft-data';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';

export function reapplyMergeEdits(item: {
  current: MergeDraftData;
  draft: MergeDraftData;
}): void {
  let { current, draft } = item;

  draft.message = current.message;

  current.edits.forEach(edit => {
    let previous: MergeFile = current.files.find(
      file => file.path === edit.path
    );

    let file: MergeFile = draft.files.find(x => x.path === edit.path);

    if (!file) {
      // A path removed on both sides must still be reviewable.
      file = { path: edit.path, isConflict: false };
      draft.files.push(file);
    }

    let retained: MergeEdit = edit;

    if (
      previous.target?.mode !== file.target?.mode ||
      previous.source?.mode !== file.source?.mode ||
      previous.target?.oid !== file.target?.oid ||
      previous.source?.oid !== file.source?.oid ||
      previous.initial?.content !== file.initial?.content ||
      previous.isConflict !== file.isConflict
    ) {
      retained = {
        path: edit.path,
        choice: 'review',
        content:
          edit.content ??
          mergeFileState({ file: previous, edit: edit }).version?.content
      };
    }

    draft.edits.push(retained);
  });

  if (current.target === draft.target && current.source === draft.source) {
    draft.errors = current.errors;
  }

  draft.notice = draft.files.some(x => x.isConflict)
    ? 'Merge refreshed. Review edits that overlap incoming changes.'
    : 'Git now merges cleanly. Review your previous edits before committing.';
}
