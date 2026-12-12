import { A11yModule } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal
} from '@angular/core';
import type { FractionTsMixUnit } from '#common/types/blockml/parts/fraction/fraction-ts-mix-unit';
import { StructQuery } from '#front/app/queries/struct.query';
import { TimeService } from '#front/app/services/time.service';
import { OverflowTooltipDirective } from '../overflow-tooltip.directive';
import { PopupDismissalDirective } from '../popup-dismissal.directive';
import { CalendarPopupComponent } from './calendar-popup/calendar-popup.component';

@Component({
  selector: 'm-calendar-selector',
  imports: [
    OverflowTooltipDirective,
    A11yModule,
    OverlayModule,
    CalendarPopupComponent,
    PopupDismissalDirective
  ],
  templateUrl: './calendar-selector.component.html',
  styleUrl: './calendar-selector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalendarSelectorComponent {
  readonly value = input<string>();
  readonly unit = input<FractionTsMixUnit>('day');
  readonly label = input('Date');
  readonly isDisabled = input(false);
  readonly valueChange = output<string>();

  readonly isOpen = signal(false);

  readonly displayValue = computed(() => {
    let value: string = this.value();

    return value
      ? this.timeService.formatCalendarDate({
          dateValue: value,
          unit: this.unit()
        })
      : 'Select date';
  });

  constructor(
    private structQuery: StructQuery,
    private timeService: TimeService
  ) {}

  get isMondayStart(): boolean {
    return this.structQuery.getValue().mproveConfig?.weekStart === 'Monday';
  }

  open(item: { trigger: HTMLButtonElement }): void {
    let { trigger } = item;

    trigger.blur();
    this.isOpen.set(true);
  }

  select(item: { value: string }): void {
    let { value } = item;

    this.isOpen.set(false);

    if (value !== this.value()) {
      this.valueChange.emit(value);
    }
  }
}
