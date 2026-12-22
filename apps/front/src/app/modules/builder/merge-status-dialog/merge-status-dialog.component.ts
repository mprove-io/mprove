import { Component, inject } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import type { MergeDraftCloseReason } from '#common/types/disk/parts/repo/merge-draft-close-reason';

const draftStateValues = ['superseded', 'unavailable'] as const;

export type MergeStatusDialogData = {
  reason: MergeDraftCloseReason | (typeof draftStateValues)[number];
};

const messageByReason: Record<MergeStatusDialogData['reason'], string> = {
  sourceMissing: 'Source branch not found',
  targetMissing: 'Target branch not found',
  bothMissing: 'Source and target branches not found',
  sourceHistoryMismatch:
    'Source branch history no longer matches the merge draft',
  targetHistoryMismatch:
    'Target branch history no longer matches the merge draft',
  bothHistoriesMismatch:
    'Source and target branch histories no longer match the merge draft',
  snapshotMissing: 'Original merge snapshot is no longer available',
  integrated: 'These changes have already been merged',
  superseded: 'Reopen the merge dialog to see the updated version',
  unavailable: 'Merge draft no longer exists'
};

@Component({
  selector: 'm-merge-status-dialog',
  templateUrl: './merge-status-dialog.component.html',
  standalone: true
})
export class MergeStatusDialogComponent {
  readonly ref: DialogRef<MergeStatusDialogData> = inject(DialogRef);

  readonly message = messageByReason[this.ref.data.reason];

  readonly title =
    this.ref.data.reason === 'superseded'
      ? 'Merge draft updated'
      : this.ref.data.reason === 'unavailable'
        ? 'Merge draft unavailable'
        : this.ref.data.reason === 'integrated'
          ? 'Merge completed'
          : 'Merge draft discarded';
}
