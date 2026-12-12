import { Component, inject } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';

export type MalloyCompilationLogDialogData = { message: string };

@Component({
  selector: 'm-malloy-compilation-log-dialog',
  templateUrl: './malloy-compilation-log-dialog.component.html',
  standalone: true
})
export class MalloyCompilationLogDialogComponent {
  readonly ref: DialogRef<MalloyCompilationLogDialogData> = inject(DialogRef);

  readonly logLines: { text: string; indent: number }[] = this.ref.data.message
    .split('\n')
    .map(text => ({
      text: text,
      indent: text.match(/^line \d+: (?:char \d+: )?/)?.[0].length ?? 0
    }));
}
