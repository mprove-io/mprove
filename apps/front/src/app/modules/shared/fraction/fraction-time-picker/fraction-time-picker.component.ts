import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  SearchablePickerComponent,
  type SearchablePickerOption
} from '../../searchable-picker/searchable-picker.component';
import { SubmittedFieldDirective } from '../../validation/submitted-field.directive';

@Component({
  selector: 'm-fraction-time-picker',
  imports: [FormsModule, SearchablePickerComponent, SubmittedFieldDirective],
  templateUrl: './fraction-time-picker.component.html'
})
export class FractionTimePickerComponent {
  readonly value = input<string>();
  readonly label = input('Time');
  readonly isMinute = input(false);
  readonly isDisabled = input(false);
  readonly valueChange = output<string>();

  readonly displayValue = computed(() => this.value()?.slice(0, 5));

  readonly hours: SearchablePickerOption[] = Array.from(
    { length: 24 },
    (_, hour) => {
      let time: string = `${String(hour).padStart(2, '0')}:00`;

      return { value: time, label: time };
    }
  );

  selectTime(item: { value: string; picker: SearchablePickerComponent }): void {
    let { value, picker } = item;

    let time: string = value.padStart(5, '0');

    if (time === this.displayValue()) {
      picker.close();
    } else {
      picker.select({ value: time });
    }
  }
}
