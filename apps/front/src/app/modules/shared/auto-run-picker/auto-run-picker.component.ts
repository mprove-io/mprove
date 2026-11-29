import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output
} from '@angular/core';
import { REFRESH_LIST } from '#common/constants/top-front';
import {
  SearchablePickerComponent,
  type SearchablePickerOption
} from '../searchable-picker/searchable-picker.component';

export type AutoRunSelection = {
  isAutoRun: boolean;
  intervalSeconds: number;
};

@Component({
  selector: 'm-auto-run-picker',
  imports: [SearchablePickerComponent],
  templateUrl: './auto-run-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AutoRunPickerComponent {
  readonly isAutoRun = input.required<boolean>();
  readonly intervalSeconds = input.required<number>();
  readonly canSetInterval = input.required<boolean>();
  readonly progress = input.required<number>();
  readonly selectionChange = output<AutoRunSelection>();

  readonly options = computed<SearchablePickerOption[]>(() => [
    { value: 'off', label: 'OFF', name: 'Auto Run: OFF' },
    ...REFRESH_LIST.filter(
      option => option.value === 0 || this.canSetInterval()
    ).map(option => ({
      value: String(option.value),
      label: option.label,
      name: `Auto Run: ${option.label}`
    }))
  ]);

  readonly selectedValue = computed(() =>
    this.isAutoRun()
      ? String(this.canSetInterval() ? this.intervalSeconds() : 0)
      : 'off'
  );

  select(item: { value: string }): void {
    let { value } = item;

    this.selectionChange.emit({
      isAutoRun: value !== 'off',
      intervalSeconds: value === 'off' ? 0 : Number(value)
    });
  }
}
