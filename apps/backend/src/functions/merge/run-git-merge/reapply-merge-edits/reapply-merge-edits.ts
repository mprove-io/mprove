import type { GetMergeDraftCheckExistsOutput } from '#backend/functions/merge/get-merge-draft-check-exists/get-merge-draft-check-exists';
import { mergeFileState } from '#common/functions/merge-file-state/merge-file-state';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';

export function reapplyMergeEdits(item: {
  current: GetMergeDraftCheckExistsOutput;
  draft: GetMergeDraftCheckExistsOutput;
}): void {
  let { current, draft } = item;

  draft.apiMergeDraft.message = current.apiMergeDraft.message;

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

  draft.apiMergeDraft.notice = draft.files.some(x => x.isConflict)
    ? 'Merge refreshed. Review edits that overlap incoming changes.'
    : 'Git now merges cleanly. Review your previous edits before committing.';
}
