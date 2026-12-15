import {
  Component,
  EventEmitter,
  Input,
  type OnDestroy,
  Output,
  signal
} from '@angular/core';
import { type DialogRef, DialogService } from '@ngneat/dialog';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import {
  CatalogSearchDialogComponent,
  type CatalogSearchDialogData,
  type CatalogSearchDialogResult
} from './catalog-search-dialog.component';

@Component({
  standalone: false,
  selector: 'm-catalog-search',
  templateUrl: './catalog-search.component.html'
})
export class CatalogSearchComponent implements OnDestroy {
  @Input({ required: true }) label: string;

  @Input({ required: true }) inputTestId: string;

  @Input({ required: true }) preview: CatalogSearchDialogData['preview'];

  @Input() chartsByModel?: boolean;

  @Input() word?: string;

  @Output() wordChange = new EventEmitter<string>();

  @Output() resultOpen = new EventEmitter<string>();

  @Output() fieldOpen = new EventEmitter<{
    modelId: string;
    fieldId: string;
  }>();

  private readonly dialog =
    signal<DialogRef<CatalogSearchDialogData, CatalogSearchDialogResult>>(
      undefined
    );

  get isOpen(): boolean {
    let isOpen: boolean = isDefined(this.dialog());

    return isOpen;
  }

  constructor(private dialogService: DialogService) {}

  open(item: { trigger: HTMLButtonElement }): void {
    let { trigger } = item;

    if (this.isOpen) {
      return;
    }

    trigger.focus();

    let dialog: DialogRef<CatalogSearchDialogData, CatalogSearchDialogResult> =
      this.dialogService.open(CatalogSearchDialogComponent, {
        closeButton: false,
        width: 'min(100%, 650px)',
        windowClass: 'catalog-search-dialog',
        data: {
          label: this.label,
          inputTestId: this.inputTestId,
          word: this.word ?? '',
          chartsByModel: this.chartsByModel,
          preview: this.preview
        }
      });

    if (isUndefined(dialog)) {
      return;
    }

    this.dialog.set(dialog);

    dialog.afterClosed$.subscribe(result => {
      this.dialog.set(undefined);
      trigger.blur();

      if (result?.kind === 'apply') {
        this.wordChange.emit(result.word);
      } else if (result?.kind === 'open') {
        this.resultOpen.emit(result.id);
      } else if (result?.kind === 'field') {
        this.fieldOpen.emit({
          modelId: result.modelId,
          fieldId: result.fieldId
        });
      }
    });
  }

  clear(item: { trigger: HTMLButtonElement }): void {
    let { trigger } = item;

    trigger.focus();

    this.wordChange.emit('');
  }

  ngOnDestroy(): void {
    this.dialog()?.close();
  }
}
