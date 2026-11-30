import { NgClass } from '@angular/common';
import {
  afterNextRender,
  Component,
  type ElementRef,
  inject,
  viewChild
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { DEFAULT_LIMIT } from '#common/constants/top';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { ValidationService } from '#front/app/services/validation.service';

export type EditChartValue =
  | { kind: 'title'; value: string }
  | { kind: 'limit' | 'firstColumnWidth' | 'valueColumnsWidth'; value: number };

const fieldUiByKind = {
  title: {
    heading: 'Edit Chart Title',
    label: 'Chart title',
    placeholder: 'Title',
    testId: 'modelChartTitleInput'
  },
  limit: {
    heading: 'Edit Limit',
    label: 'Limit',
    placeholder: 'Limit',
    testId: 'modelLimitInput'
  },
  firstColumnWidth: {
    heading: 'Edit First Column Width',
    label: 'First column width',
    placeholder: 'First column width',
    testId: 'pivotFirstColumnWidthInput'
  },
  valueColumnsWidth: {
    heading: 'Edit Value Columns Width',
    label: 'Value columns width',
    placeholder: 'Value columns width',
    testId: 'pivotValueColumnsWidthInput'
  }
};

@Component({
  selector: 'm-edit-chart-value-dialog',
  templateUrl: './edit-chart-value-dialog.component.html',
  imports: [NgClass, ReactiveFormsModule, SharedModule]
})
export class EditChartValueDialogComponent {
  readonly ref = inject<DialogRef<EditChartValue, EditChartValue>>(DialogRef);

  readonly kind = this.ref.data.kind;

  readonly fieldUi = fieldUiByKind[this.kind];

  readonly isNumeric = this.kind !== 'title';

  readonly valueControl = new FormControl(String(this.ref.data.value ?? ''), {
    nonNullable: true,
    validators: this.isNumeric
      ? [
          Validators.required,
          ValidationService.integerOrEmptyValidator,
          Validators.min(1),
          Validators.max(
            this.kind === 'limit'
              ? Number(DEFAULT_LIMIT)
              : Number.MAX_SAFE_INTEGER
          )
        ]
      : [Validators.required]
  });

  readonly valueForm = new FormGroup({ value: this.valueControl });

  private readonly valueInput =
    viewChild.required<ElementRef<HTMLInputElement>>('valueInput');

  constructor() {
    afterNextRender(() => {
      this.valueInput().nativeElement.focus();
    });
  }

  save(): void {
    let value: string = this.valueControl.value.trim();

    this.valueControl.setValue(value);
    this.valueControl.markAsTouched();

    if (this.valueControl.valid) {
      let result: EditChartValue =
        this.kind === 'title'
          ? { kind: this.kind, value: value }
          : { kind: this.kind, value: Number(value) };

      this.ref.close(result);
    }
  }
}
