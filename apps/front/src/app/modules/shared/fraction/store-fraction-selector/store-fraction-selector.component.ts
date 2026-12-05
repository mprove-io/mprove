import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild
} from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionControl } from '#common/types/blockml/parts/fraction/fraction-control';
import type { EventFractionUpdate } from '#common/types/front/fraction/event-fraction-update';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';

@Component({
  standalone: false,
  selector: 'm-store-fraction-selector',
  templateUrl: 'store-fraction-selector.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoreFractionSelectorComponent {
  @ViewChild('fractionSelectorSelect', { static: false })
  fractionSelectorSelect: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.fractionSelectorSelect?.close();
  }

  @Input() fraction: Fraction;
  @Input() isFirst: boolean;
  @Input() fractionIndex: number;
  @Input() isDisabled: boolean;
  @Input() fractionControl: FractionControl;

  @Output() fractionUpdate = new EventEmitter<EventFractionUpdate>();

  constructor(private fb: FormBuilder) {}

  emitFractionUpdate() {
    this.fractionUpdate.emit({
      fraction: this.fraction,
      fractionIndex: this.fractionIndex
    });
  }

  valueChange(item: { value: string }) {
    let { value } = item;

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
