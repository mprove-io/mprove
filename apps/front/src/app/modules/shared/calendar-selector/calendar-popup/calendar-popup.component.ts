import {
  CdkVirtualScrollViewport,
  ScrollingModule
} from '@angular/cdk/scrolling';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  Injector,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { filter, take } from 'rxjs';
import type { FractionTsMixUnit } from '#common/types/blockml/parts/fraction/fraction-ts-mix-unit';
import { TimeService } from '#front/app/services/time.service';
import { OverflowTooltipDirective } from '../../overflow-tooltip.directive';

const monthNames: string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

const weekdayNames: string[] = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat'
];

const maxYear = 9999;

const yearRadius = 100;

type CalendarWeek = {
  days: number[];
  firstDay: number;
  startDate: string;
};

@Component({
  selector: 'm-calendar-popup',
  imports: [ScrollingModule, OverflowTooltipDirective],
  templateUrl: './calendar-popup.component.html',
  styleUrl: './calendar-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalendarPopupComponent {
  readonly value = input<string>();
  readonly unit = input<FractionTsMixUnit>('day');
  readonly isMondayStart = input(false);
  readonly dateSelect = output<string>();

  readonly today: Date = new Date();
  readonly monthNames = monthNames;
  readonly quarters: number[] = [1, 2, 3, 4];
  readonly yearHeight = 28;
  readonly firstYear: number = this.today.getFullYear() - yearRadius;
  readonly years: number[] = Array.from(
    { length: 2 * yearRadius + 1 },
    (_, index) => this.firstYear + index
  );
  readonly yearViewport = viewChild.required(CdkVirtualScrollViewport);

  private readonly injector = inject(Injector);
  private readonly timeService = inject(TimeService);
  private readonly draftValue = signal<string>(undefined);

  readonly selectedParts = computed(() => {
    let value: string = this.draftValue() ?? this.value();

    let parts: number[] = value?.split('-').map(Number) ?? [];

    let [year, month, day] = parts;

    if (
      year >= 1 &&
      year <= maxYear &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      return { year: year, month: month, day: day };
    }

    return undefined;
  });

  readonly selectedWeekStart = computed(() => {
    let value: string = this.draftValue() ?? this.value();

    return this.selectedParts()
      ? this.timeService.getWeekStartDate({ dateValue: value })
      : undefined;
  });

  readonly valueToSet = computed(() => {
    let value: string = this.draftValue();

    let unit: FractionTsMixUnit = this.unit();

    if (unit === 'week') {
      return this.selectedWeekStart();
    }

    if (!value) {
      return this.selectedParts() ? this.value() : undefined;
    }

    return unit === 'quarter'
      ? this.timeService.getQuarterStartDate({ dateValue: value })
      : value;
  });

  readonly displayValue = computed(() => {
    let value: string = this.valueToSet();

    return value
      ? this.timeService.formatCalendarDate({
          dateValue: value,
          unit: this.unit()
        })
      : 'No date selected';
  });

  readonly browsedYear = signal<number>(undefined);
  readonly browsedMonth = signal<number>(undefined);
  readonly year = computed(
    () =>
      this.browsedYear() ??
      this.selectedParts()?.year ??
      this.today.getFullYear()
  );
  readonly month = computed(
    () =>
      this.browsedMonth() ??
      this.selectedParts()?.month ??
      this.today.getMonth() + 1
  );
  readonly weekdays = computed(() =>
    this.isMondayStart()
      ? [...weekdayNames.slice(1), weekdayNames[0]]
      : weekdayNames
  );
  readonly title = computed(
    () => `${monthNames[this.month() - 1]} ${this.year()}`
  );
  readonly quarter = computed(() => Math.ceil(this.month() / 3));
  readonly isDayGridVisible = computed(
    () =>
      this.unit() !== 'year' &&
      this.unit() !== 'month' &&
      this.unit() !== 'quarter'
  );
  readonly days = computed(() => {
    let date: Date = new Date(0);

    // setUTCFullYear handles years 1–99 without shifting them to 1901–1999.
    date.setUTCFullYear(this.year(), this.month() - 1, 1);

    let offset: number =
      (date.getUTCDay() + (this.isMondayStart() ? 6 : 0)) % 7;

    date.setUTCFullYear(this.year(), this.month(), 0);

    let length: number = date.getUTCDate();

    return Array.from({ length: offset + length }, (_, index) => {
      let day: number = index - offset + 1;

      return day >= 1 ? day : 0;
    });
  });

  readonly weeks = computed((): CalendarWeek[] => {
    let days: number[] = this.days();

    let weeks: CalendarWeek[] = Array.from(
      { length: Math.ceil(days.length / 7) },
      (_, index) => {
        let weekDays: number[] = days.slice(index * 7, index * 7 + 7);

        let firstDay: number = weekDays.find(day => day > 0);

        let dateValue: string = this.formatDateValue({
          year: this.year(),
          month: this.month(),
          day: firstDay
        });

        let startDate: string = this.timeService.getWeekStartDate({
          dateValue: dateValue
        });

        return { days: weekDays, firstDay: firstDay, startDate: startDate };
      }
    );

    return weeks;
  });

  ngAfterViewInit(): void {
    let viewport: CdkVirtualScrollViewport = this.yearViewport();

    // Wait until virtual scrolling has rendered its spacer before scrolling.
    viewport.renderedRangeStream
      .pipe(
        filter(range => range.end > 0),
        take(1)
      )
      .subscribe(() => {
        afterNextRender(
          {
            mixedReadWrite: () => this.scrollToYear({ year: this.year() })
          },
          { injector: this.injector }
        );
      });
  }

  selectYear(item: { year: number }): void {
    let { year } = item;

    this.browsedYear.set(year);

    if (!this.isDayGridVisible()) {
      this.selectDate({
        year: year,
        month: this.unit() === 'year' ? 1 : this.month(),
        day: 1
      });
    }
  }

  selectMonth(item: { month: number }): void {
    let { month } = item;

    this.browsedMonth.set(month);

    if (!this.isDayGridVisible()) {
      this.selectDate({ year: this.year(), month: month, day: 1 });
    }
  }

  selectToday(): void {
    let unit: FractionTsMixUnit = this.unit();

    let year: number = this.today.getFullYear();

    let month: number = unit === 'year' ? 1 : this.today.getMonth() + 1;

    this.browsedYear.set(year);
    this.browsedMonth.set(month);

    this.selectDate({
      year: year,
      month: month,
      day: this.isDayGridVisible() ? this.today.getDate() : 1
    });

    this.scrollToYear({ year: year });
  }

  selectDate(item: { year: number; month: number; day: number }): void {
    let { year, month, day } = item;

    let value: string = this.formatDateValue({
      year: year,
      month: month,
      day: day
    });

    this.draftValue.set(value);
  }

  private formatDateValue(item: {
    year: number;
    month: number;
    day: number;
  }): string {
    let { year, month, day } = item;

    let value: string = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    return value;
  }

  setDate(): void {
    let value: string = this.valueToSet();

    if (value) {
      this.dateSelect.emit(value);
    }
  }

  private scrollToYear(item: { year: number }): void {
    let { year } = item;

    let viewport: CdkVirtualScrollViewport = this.yearViewport();

    let centerOffset: number =
      (viewport.getViewportSize() - this.yearHeight) / 2;

    viewport.scrollToOffset(
      Math.max(0, (year - this.firstYear) * this.yearHeight - centerOffset)
    );
  }
}
