import type { ConnectedPosition } from '@angular/cdk/overlay';
import {
  Component,
  InjectionToken,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { FormControl } from '@angular/forms';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';

export const PARAMETER_VALUE_DIALOG = new InjectionToken<boolean>(
  'PARAMETER_VALUE_DIALOG'
);

type ValueEdit = {
  control: FormControl<string>;
  originalControl: FormControl<string> | FormControl<string | number>;
  originalValue: string | number;
  isSuggestionsEnabled: boolean;
};

export type FractionValueSuggestion = {
  id: number;
  name: string;
  disabled?: boolean;
  errorMessage?: string;
};

@Component({
  standalone: false,
  selector: 'm-fraction-value-input',
  templateUrl: './fraction-value-input.component.html'
})
export class FractionValueInputComponent {
  readonly control = input.required<
    FormControl<string> | FormControl<string | number>
  >();
  readonly label = input.required<string>();
  readonly testId = input.required<string>();
  readonly inputClass = input('');
  readonly popupWidth = input(288);
  readonly isDisabled = input(false);
  readonly trimOnSave = input(false);
  readonly inputMode = input<'numeric'>();
  readonly isSuggestionsEnabled = input(false);
  readonly isSuggestionsLoading = input(false);
  readonly suggestions = input<FractionValueSuggestion[]>([]);
  readonly valueCommit = output();
  readonly suggestionsOpen = output();
  readonly suggestionsSearch = output<string>();
  readonly suggestionsClose = output();

  readonly isDialogEnabled = input(
    inject(PARAMETER_VALUE_DIALOG, { optional: true }) === true
  );

  readonly edit = signal<ValueEdit>(undefined);

  readonly positions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 4
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4
    }
  ];

  open(): void {
    let originalControl: FormControl<string> | FormControl<string | number> =
      this.control();

    if (this.isDisabled() || originalControl.disabled) {
      return;
    }

    let originalValue: string | number = originalControl.value;

    let isSuggestionsEnabled: boolean = this.isSuggestionsEnabled();

    this.edit.set({
      control: new FormControl(String(originalValue ?? ''), {
        nonNullable: true,
        validators: originalControl.validator
      }),
      originalControl: originalControl,
      originalValue: originalValue,
      isSuggestionsEnabled: isSuggestionsEnabled
    });

    if (isSuggestionsEnabled) {
      this.suggestionsOpen.emit();
    }
  }

  close(): void {
    let edit: ValueEdit = this.edit();

    if (isUndefined(edit)) {
      return;
    }

    this.edit.set(undefined);

    if (edit.isSuggestionsEnabled) {
      this.suggestionsClose.emit();
    }
  }

  searchSuggestions(item: { term: string }): void {
    let { term } = item;

    if (this.isSuggestionsEnabled()) {
      this.suggestionsSearch.emit(term);
    }
  }

  save(): void {
    let edit: ValueEdit = this.edit();

    if (isUndefined(edit)) {
      return;
    }

    let { control, originalControl, originalValue } = edit;

    if (this.trimOnSave()) {
      control.setValue(control.value.trim());
    }

    control.markAsTouched();

    if (!control.valid) {
      return;
    }

    this.close();

    let value: string = control.value;

    if (
      value === String(originalValue ?? '') ||
      this.control() !== originalControl ||
      originalControl.value !== originalValue ||
      this.isDisabled() ||
      originalControl.disabled
    ) {
      return;
    }

    originalControl.markAsDirty();
    originalControl.markAsTouched();
    originalControl.setValue(value);

    this.valueCommit.emit();
  }
}
