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
  | { kind: 'limit'; value: number };

@Component({
  selector: 'm-edit-chart-value-dialog',
  templateUrl: './edit-chart-value-dialog.component.html',
  imports: [NgClass, ReactiveFormsModule, SharedModule]
})
export class EditChartValueDialogComponent {
  readonly ref = inject<DialogRef<EditChartValue, EditChartValue>>(DialogRef);

  readonly valueControl = new FormControl(String(this.ref.data.value ?? ''), {
    nonNullable: true,
    validators:
      this.ref.data.kind === 'limit'
        ? [
            Validators.required,
            ValidationService.integerOrEmptyValidator,
            Validators.min(1),
            Validators.max(Number(DEFAULT_LIMIT))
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
        this.ref.data.kind === 'limit'
          ? { kind: 'limit', value: Number(value) }
          : { kind: 'title', value: value };

      this.ref.close(result);
    }
  }
}
