import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionControl } from '#common/types/blockml/parts/fraction/fraction-control';
import type { EventFractionUpdate } from '#common/types/front/fraction/event-fraction-update';

@Component({
  standalone: false,
  selector: 'm-store-fraction-date-picker',
  templateUrl: 'store-fraction-date-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoreFractionDatePickerComponent {
  @Input() metricsStartDateYYYYMMDD: string;
  @Input() metricsEndDateYYYYMMDD: string;
  @Input() fraction: Fraction;
  @Input() isFirst: boolean;
  @Input() fractionIndex: number;
  @Input() isMetricsPage: boolean;
  @Input() isDisabled: boolean;
  @Input() fractionControl: FractionControl;

  @Output() fractionUpdate = new EventEmitter<EventFractionUpdate>();

  emitFractionUpdate() {
    this.fractionUpdate.emit({
      fraction: this.fraction,
      fractionIndex: this.fractionIndex
    });
  }

  dateValueChanged(item: { value: string }): void {
    let { value } = item;

    if (isDefined(this.fractionControl) && isDefined(this.fraction)) {
      let newControl = makeCopy(this.fractionControl);

      newControl.value = value;

      let newFraction = makeCopy(this.fraction);

      let controlIndex = newFraction.controls.findIndex(
        control => control.name === this.fractionControl.name
      );

      newFraction.controls = [
        ...newFraction.controls.slice(0, controlIndex),
        newControl,
        ...newFraction.controls.slice(controlIndex + 1)
      ];

      this.fraction = newFraction;
      this.emitFractionUpdate();
    }
  }
}
