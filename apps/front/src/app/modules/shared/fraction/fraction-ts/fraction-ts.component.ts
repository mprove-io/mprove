import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  type TemplateRef,
  ViewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import { NgSelectComponent } from '@ng-select/ng-select';
import { type DialogRef, DialogService } from '@ngneat/dialog';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionOperator } from '#common/types/blockml/parts/fraction/fraction-operator';
import type { FractionTsMixUnit } from '#common/types/blockml/parts/fraction/fraction-ts-mix-unit';
import {
  type FractionTsMomentType,
  fractionTsMomentTypeValues
} from '#common/types/blockml/parts/fraction/fraction-ts-moment-type';
import type { FractionType } from '#common/types/blockml/parts/fraction/fraction-type';
import type { EventFractionUpdate } from '#common/types/front/fraction/event-fraction-update';
import type { TimeSpec } from '#common/types/shared/time/timespec';
import { StructQuery } from '#front/app/queries/struct.query';
import { TimeService } from '#front/app/services/time.service';
import { ValidationService } from '#front/app/services/validation.service';
import type { SearchablePickerOption } from '../../searchable-picker/searchable-picker.component';
import {
  FractionTsLastCompleteOptionItem,
  FractionTsMixUnitItem,
  FractionTsMomentTypesItem,
  FractionTsUnitItem,
  FractionTypeItem
} from '../fraction.component';

const dayEqualityFractionTypes = [
  'TsIsOnDay',
  'TsIsNotOnDay'
] satisfies FractionType[];

const timeBoundaryFractionTypes = [
  'TsIsBefore',
  'TsIsThrough',
  'TsIsAfter',
  'TsIsStarting',
  'TsIsBeginFor',
  'TsIsNotBeginFor'
] satisfies FractionType[];

const offsetMomentTypes = ['Ago', 'FromNow'] satisfies FractionTsMomentType[];

const offsetMomentReference = 'Offset';

const lastWeekdayMomentReference = 'LastWeekday';

const nextWeekdayMomentReference = 'NextWeekday';

const calendarEqualityMomentTypes = [
  'Literal',
  'This',
  'Last',
  'Next',
  ...offsetMomentTypes
] satisfies FractionTsMomentType[];

const dayEqualityMomentTypes = [
  ...calendarEqualityMomentTypes,
  'Today',
  'Yesterday',
  'Tomorrow'
] satisfies FractionTsMomentType[];

const timestampEqualityMomentTypes = [
  'Timestamp',
  'Now'
] satisfies FractionTsMomentType[];

const pastRangeFractionTypes = [
  'TsIsInLast',
  'TsIsNotInLast'
] satisfies FractionType[];

const futureRangeFractionTypes = [
  'TsIsInNext',
  'TsIsNotInNext'
] satisfies FractionType[];

const durationRangeFractionTypes = [
  'TsIsBeginFor',
  'TsIsNotBeginFor'
] satisfies FractionType[];

const betweenRangeFractionTypes = [
  'TsIsBetween',
  'TsIsNotBetween'
] satisfies FractionType[];

type FractionTsTypeItem = FractionTypeItem & { unitLabel?: string };

type MomentReferenceOption = {
  label: string;
  name?: string;
  value:
    | FractionTsMomentType
    | typeof offsetMomentReference
    | typeof lastWeekdayMomentReference
    | typeof nextWeekdayMomentReference;
};

type ReportTimeMatchOption = {
  kind: 'match';
  value: MomentReferenceOption['value'];
  isDayOnly?: boolean;
} & SearchablePickerOption;

type ReportTimeFilterOption =
  | ReportTimeMatchOption
  | ({ kind: 'operator'; value: FractionType } & SearchablePickerOption);

const matchTimeGroup = 'Match a time';

const boundaryGroup = 'Set a boundary';

const rangeGroup = 'Set a range';

const reportTimeFilterOptions: ReportTimeFilterOption[] = [
  {
    kind: 'operator',
    value: 'TsIsInLast',
    label: 'in last',
    group: rangeGroup
  },
  {
    kind: 'operator',
    value: 'TsIsInNext',
    label: 'in next',
    group: rangeGroup
  },
  {
    kind: 'operator',
    value: 'TsIsBetween',
    label: 'between',
    group: rangeGroup
  },
  {
    kind: 'operator',
    value: 'TsIsBefore',
    label: 'before',
    group: boundaryGroup
  },
  {
    kind: 'operator',
    value: 'TsIsAfter',
    label: 'after',
    group: boundaryGroup
  },
  {
    kind: 'operator',
    value: 'TsIsThrough',
    label: 'through',
    group: boundaryGroup
  },
  {
    kind: 'operator',
    value: 'TsIsStarting',
    label: 'starting at',
    group: boundaryGroup
  },
  {
    kind: 'operator',
    value: 'TsIsBeginFor',
    label: 'beginning at',
    group: boundaryGroup
  },
  {
    kind: 'match',
    value: 'Literal',
    label: 'on calendar',
    group: matchTimeGroup
  },
  {
    kind: 'match',
    value: 'Today',
    label: 'today',
    group: matchTimeGroup,
    isDayOnly: true
  },
  {
    kind: 'match',
    value: 'Yesterday',
    label: 'yesterday',
    group: matchTimeGroup,
    isDayOnly: true
  },
  {
    kind: 'match',
    value: 'Tomorrow',
    label: 'tomorrow',
    group: matchTimeGroup,
    isDayOnly: true
  },
  { kind: 'match', value: 'This', label: 'this', group: matchTimeGroup },
  { kind: 'match', value: 'Last', label: 'last', group: matchTimeGroup },
  {
    kind: 'match',
    value: lastWeekdayMomentReference,
    label: 'last day of week',
    group: matchTimeGroup,
    isDayOnly: true
  },
  { kind: 'match', value: 'Next', label: 'next', group: matchTimeGroup },
  {
    kind: 'match',
    value: nextWeekdayMomentReference,
    label: 'next day of week',
    group: matchTimeGroup,
    isDayOnly: true
  },
  {
    kind: 'match',
    value: offsetMomentReference,
    label: 'relative ... ago / from now',
    name: 'relative',
    group: matchTimeGroup
  }
];

const momentUnitFieldByTypeField = {
  tsMomentType: 'tsMomentUnit',
  tsFromMomentType: 'tsFromMomentUnit',
  tsToMomentType: 'tsToMomentUnit'
} as const satisfies Partial<Record<keyof Fraction, keyof Fraction>>;

type MomentTypeField = keyof typeof momentUnitFieldByTypeField;

type ReportTimeField = keyof Pick<
  Fraction,
  | 'type'
  | 'tsMomentType'
  | 'tsMomentUnit'
  | 'tsFromMomentUnit'
  | 'tsToMomentUnit'
  | 'tsForUnit'
  | 'tsLastUnit'
  | 'tsLastCompleteOption'
  | 'tsNextUnit'
>;

type ReportTimeValueField = keyof Pick<
  Fraction,
  | 'tsTimestampValue'
  | 'tsFromTimestampValue'
  | 'tsToTimestampValue'
  | 'tsMomentAgoFromNowQuantity'
  | 'tsFromMomentAgoFromNowQuantity'
  | 'tsToMomentAgoFromNowQuantity'
  | 'tsForValue'
  | 'tsLastValue'
  | 'tsNextValue'
>;

type ReportTimeValueDialogData = {
  label: string;
  testId: string;
  isNumeric: boolean;
  control: FormControl<string>;
};

@Component({
  standalone: false,
  selector: 'm-fraction-ts',
  templateUrl: 'fraction-ts.component.html',
  styleUrls: ['fraction-ts.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FractionTsComponent implements OnInit, OnChanges {
  readonly reportTimeFilterOptions = reportTimeFilterOptions;

  readonly reportMatchTimeGroup = matchTimeGroup;

  readonly betweenRangeFractionTypes: FractionType[] =
    betweenRangeFractionTypes;

  readonly fractionOperatorAnd: FractionOperator = 'And';

  readonly singleBoundaryFractionTypes: FractionType[] = [
    'TsIsBefore',
    'TsIsThrough',
    'TsIsAfter',
    'TsIsStarting',
    'TsIsBeginFor',
    'TsIsOnTimestamp',
    'TsIsNotBeginFor',
    'TsIsNotOnTimestamp'
  ];

  readonly timeBoundaryFractionTypes: FractionType[] =
    timeBoundaryFractionTypes;

  readonly relativePeriodMomentTypes: FractionTsMomentType[] = [
    'This',
    'Last',
    'Next'
  ];

  readonly dayEqualityFractionTypes: FractionType[] = dayEqualityFractionTypes;

  readonly adjacentPeriodMomentTypes: FractionTsMomentType[] = ['Last', 'Next'];

  readonly calendarBoundaryFractionTypes: FractionType[] = [
    'TsIsOnYear',
    'TsIsOnQuarter',
    'TsIsOnMonth',
    'TsIsOnWeek',
    'TsIsOnDay',
    'TsIsOnHour',
    'TsIsOnMinute',
    'TsIsBefore',
    'TsIsThrough',
    'TsIsAfter',
    'TsIsStarting',
    'TsIsBeginFor',
    'TsIsNotOnYear',
    'TsIsNotOnQuarter',
    'TsIsNotOnMonth',
    'TsIsNotOnWeek',
    'TsIsNotOnDay',
    'TsIsNotOnHour',
    'TsIsNotOnMinute',
    'TsIsNotBeginFor'
  ];

  readonly offsetMomentTypes: FractionTsMomentType[] = offsetMomentTypes;

  readonly calendarEqualityFractionTypes: FractionType[] = [
    'TsIsOnYear',
    'TsIsOnQuarter',
    'TsIsOnMonth',
    'TsIsOnWeek',
    'TsIsOnDay',
    'TsIsOnHour',
    'TsIsOnMinute',
    'TsIsNotOnYear',
    'TsIsNotOnQuarter',
    'TsIsNotOnMonth',
    'TsIsNotOnWeek',
    'TsIsNotOnDay',
    'TsIsNotOnHour',
    'TsIsNotOnMinute'
  ];

  readonly yearEqualityFractionTypes: FractionType[] = [
    'TsIsOnYear',
    'TsIsNotOnYear'
  ];

  readonly quarterEqualityFractionTypes: FractionType[] = [
    'TsIsOnQuarter',
    'TsIsNotOnQuarter'
  ];

  readonly monthEqualityFractionTypes: FractionType[] = [
    'TsIsOnMonth',
    'TsIsNotOnMonth'
  ];

  readonly weekEqualityFractionTypes: FractionType[] = [
    'TsIsOnWeek',
    'TsIsNotOnWeek'
  ];

  readonly hourEqualityFractionTypes: FractionType[] = [
    'TsIsOnHour',
    'TsIsNotOnHour'
  ];

  readonly minuteEqualityFractionTypes: FractionType[] = [
    'TsIsOnMinute',
    'TsIsNotOnMinute'
  ];

  readonly durationRangeFractionTypes: FractionType[] =
    durationRangeFractionTypes;

  readonly pastRangeFractionTypes: FractionType[] = pastRangeFractionTypes;

  readonly futureRangeFractionTypes: FractionType[] = futureRangeFractionTypes;

  @ViewChild('fractionTsTypeSelect', { static: false })
  fractionTsTypeSelectElement: NgSelectComponent;

  @ViewChild('fractionTsEqualityUnitSelect', { static: false })
  fractionTsEqualityUnitSelectElement: NgSelectComponent;

  @ViewChild('fractionTsMomentTypeSelect', { static: false })
  fractionTsMomentTypeSelectElement: NgSelectComponent;

  @ViewChild('tsMomentOnUnitSelect', { static: false })
  tsMomentOnUnitSelectElement: NgSelectComponent;

  @ViewChild('tsMomentAgoFromNowUnitSelect', { static: false })
  tsMomentAgoFromNowUnitSelectElement: NgSelectComponent;

  @ViewChild('tsMomentOffsetDirectionSelect', { static: false })
  tsMomentOffsetDirectionSelectElement: NgSelectComponent;

  @ViewChild('fractionTsFromMomentTypeSelect', { static: false })
  fractionTsFromMomentTypeSelectElement: NgSelectComponent;

  @ViewChild('fractionTsToMomentTypeSelect', { static: false })
  fractionTsToMomentTypeSelectElement: NgSelectComponent;

  @ViewChild('tsForUnitsSelect', { static: false })
  tsForUnitsSelectElement: NgSelectComponent;

  @ViewChild('tsLastUnitsSelect', { static: false })
  tsLastUnitsSelectElement: NgSelectComponent;

  @ViewChild('tsLastCompleteOptionsSelect', { static: false })
  tsLastCompleteOptionsSelectElement: NgSelectComponent;

  @ViewChild('tsNextUnitsSelect', { static: false })
  tsNextUnitsSelectElement: NgSelectComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.fractionTsTypeSelectElement?.close();
    this.fractionTsEqualityUnitSelectElement?.close();
    this.fractionTsMomentTypeSelectElement?.close();
    this.tsMomentOnUnitSelectElement?.close();
    this.tsMomentAgoFromNowUnitSelectElement?.close();
    this.tsMomentOffsetDirectionSelectElement?.close();
    this.fractionTsFromMomentTypeSelectElement?.close();
    this.fractionTsToMomentTypeSelectElement?.close();
    this.tsForUnitsSelectElement?.close();
    this.tsLastUnitsSelectElement?.close();
    this.tsLastCompleteOptionsSelectElement?.close();
    this.tsNextUnitsSelectElement?.close();
  }

  @Input() isDisabled: boolean;
  @Input() fraction: Fraction;
  @Input() fractionIndex: number;
  @Input() isFirst: boolean;
  @Input() isMetrics: boolean;
  @Input() timeSpec?: TimeSpec;
  @Input() fieldTimeframe?: string;

  fieldTimeframeLevel: number = 0;

  @Output() fractionUpdate = new EventEmitter<EventFractionUpdate>();

  @ViewChild('reportTimeValueDialog')
  private reportTimeValueDialog: TemplateRef<{
    $implicit: DialogRef<ReportTimeValueDialogData, string>;
  }>;

  tsForValueForm: FormGroup<{
    tsForValue: FormControl<string | number>;
  }>;
  tsLastValueForm: FormGroup<{
    tsLastValue: FormControl<string | number>;
  }>;
  tsNextValueForm: FormGroup<{
    tsNextValue: FormControl<string | number>;
  }>;

  tsTimestampValueForm: FormGroup<{
    tsTimestampValue: FormControl<string>;
  }>;
  tsFromTimestampValueForm: FormGroup<{
    tsFromTimestampValue: FormControl<string>;
  }>;
  tsToTimestampValueForm: FormGroup<{
    tsToTimestampValue: FormControl<string>;
  }>;

  tsMomentAgoFromNowQuantityForm: FormGroup<{
    tsMomentAgoFromNowQuantity: FormControl<string | number>;
  }>;
  tsFromMomentAgoFromNowQuantityForm: FormGroup<{
    tsFromMomentAgoFromNowQuantity: FormControl<string | number>;
  }>;
  tsToMomentAgoFromNowQuantityForm: FormGroup<{
    tsToMomentAgoFromNowQuantity: FormControl<string | number>;
  }>;

  readonly fractionTsTypesList: FractionTypeItem[] = [];
  private readonly fractionTsOnUnitOptions: FractionTypeItem[] = [];
  private readonly fractionTsNotOnUnitOptions: FractionTypeItem[] = [];
  private readonly offsetOnUnitOptions: FractionTypeItem[] = [];
  private readonly offsetNotOnUnitOptions: FractionTypeItem[] = [];

  fractionTsTypesFullList: FractionTsTypeItem[] = [
    {
      label: 'is any value',
      value: 'TsIsAnyValue',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is in last',
      value: 'TsIsInLast',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is',
      unitLabel: 'Day',
      value: 'TsIsOnDay',
      operator: 'Or',
      timeframeLevel: 5
    },
    {
      label: 'is',
      unitLabel: 'Week',
      value: 'TsIsOnWeek',
      operator: 'Or',
      timeframeLevel: 6
    },
    {
      label: 'is',
      unitLabel: 'Month',
      value: 'TsIsOnMonth',
      operator: 'Or',
      timeframeLevel: 7
    },
    {
      label: 'is',
      unitLabel: 'Quarter',
      value: 'TsIsOnQuarter',
      operator: 'Or',
      timeframeLevel: 8
    },
    {
      label: 'is',
      unitLabel: 'Year',
      value: 'TsIsOnYear',
      operator: 'Or',
      timeframeLevel: 9
    },
    {
      label: 'is',
      unitLabel: 'Hour',
      value: 'TsIsOnHour',
      operator: 'Or',
      timeframeLevel: 4
    },
    {
      label: 'is',
      unitLabel: 'Minute',
      value: 'TsIsOnMinute',
      operator: 'Or',
      timeframeLevel: 3
    },
    {
      label: 'is',
      unitLabel: 'Timestamp',
      value: 'TsIsOnTimestamp',
      operator: 'Or',
      timeframeLevel: 1
    },
    {
      label: 'is between',
      value: 'TsIsBetween',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is in next',
      value: 'TsIsInNext',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is after',
      value: 'TsIsAfter',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is starting at',
      value: 'TsIsStarting',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is beginning at',
      value: 'TsIsBeginFor',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is before',
      value: 'TsIsBefore',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is through',
      value: 'TsIsThrough',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is null',
      value: 'TsIsNull',
      operator: 'Or',
      timeframeLevel: 0
    },
    {
      label: 'is not in last',
      value: 'TsIsNotInLast',
      operator: 'And',
      timeframeLevel: 0
    },
    {
      label: 'is not',
      unitLabel: 'Day',
      value: 'TsIsNotOnDay',
      operator: 'And',
      timeframeLevel: 5
    },
    {
      label: 'is not',
      unitLabel: 'Week',
      value: 'TsIsNotOnWeek',
      operator: 'And',
      timeframeLevel: 6
    },
    {
      label: 'is not',
      unitLabel: 'Month',
      value: 'TsIsNotOnMonth',
      operator: 'And',
      timeframeLevel: 7
    },
    {
      label: 'is not',
      unitLabel: 'Quarter',
      value: 'TsIsNotOnQuarter',
      operator: 'And',
      timeframeLevel: 8
    },
    {
      label: 'is not',
      unitLabel: 'Year',
      value: 'TsIsNotOnYear',
      operator: 'And',
      timeframeLevel: 9
    },
    {
      label: 'is not',
      unitLabel: 'Hour',
      value: 'TsIsNotOnHour',
      operator: 'And',
      timeframeLevel: 4
    },
    {
      label: 'is not',
      unitLabel: 'Minute',
      value: 'TsIsNotOnMinute',
      operator: 'And',
      timeframeLevel: 3
    },
    {
      label: 'is not',
      unitLabel: 'Timestamp',
      value: 'TsIsNotOnTimestamp',
      operator: 'And',
      timeframeLevel: 1
    },
    {
      label: 'is not between',
      value: 'TsIsNotBetween',
      operator: 'And',
      timeframeLevel: 0
    },
    {
      label: 'is not in next',
      value: 'TsIsNotInNext',
      operator: 'And',
      timeframeLevel: 0
    },
    // {
    //   label: 'is not after',
    //   value: 'TsIsNotAfter', // is through
    //   operator: 'And',
    //   level: 0
    // },
    // {
    //   label: 'is not starting at',
    //   value: 'TsIsNotStarting', // is before
    //   operator: 'And',
    //   level: 0
    // },
    {
      label: 'is not beginning at',
      value: 'TsIsNotBeginFor',
      operator: 'And',
      timeframeLevel: 0
    },
    // {
    //   label: 'is not before',
    //   value: 'TsIsNotBefore', // is starting
    //   operator: 'And',
    //   level: 0
    // },
    // {
    //   label: 'is not through',
    //   value: 'TsIsNotThrough', // is after
    //   operator: 'And',
    //   level: 0
    // },
    {
      label: 'is not null',
      value: 'TsIsNotNull',
      operator: 'And',
      timeframeLevel: 0
    }
  ];

  fractionTsMomentTypesList: FractionTsMomentTypesItem[] = [];
  momentReferenceOptions: MomentReferenceOption[] = [];
  rangeMomentReferenceOptions: MomentReferenceOption[] = [];

  fractionTsMomentTypesFullList: FractionTsMomentTypesItem[] = [
    {
      label: 'calendar',
      value: 'Literal'
    },
    {
      label: 'today',
      value: 'Today'
    },
    {
      label: 'yesterday',
      value: 'Yesterday'
    },
    {
      label: 'tomorrow',
      value: 'Tomorrow'
    },
    {
      label: 'this',
      value: 'This'
    },
    {
      label: 'last',
      value: 'Last'
    },
    {
      label: 'next',
      value: 'Next'
    },
    {
      label: 'ago',
      value: 'Ago'
    },
    {
      label: 'from now',
      value: 'FromNow'
    },
    {
      label: 'now',
      value: 'Now'
    },
    {
      label: 'timestamp',
      value: 'Timestamp'
    }
  ];

  readonly offsetDirectionOptions: FractionTsMomentTypesItem[] =
    this.fractionTsMomentTypesFullList.filter(option =>
      this.offsetMomentTypes.includes(option.value)
    );

  fractionTsAgoFromNowUnitsList: FractionTsMixUnitItem[] = [];

  reportOffsetUnitOptions: FractionTsMixUnitItem[] = [];
  weekdayOptions: FractionTsMixUnitItem[] = [];
  fractionTsLiteralUnitsList: FractionTsMixUnitItem[] = [];

  fractionTsMixUnitsTempList: FractionTsMixUnitItem[] = [
    {
      label: 'day',
      value: 'day',
      timeframeLevel: 5
    },
    {
      label: 'week',
      value: 'week',
      timeframeLevel: 6
    },
    {
      label: 'month',
      value: 'month',
      timeframeLevel: 7
    },
    {
      label: 'quarter',
      value: 'quarter',
      timeframeLevel: 8
    },
    {
      label: 'year',
      value: 'year',
      timeframeLevel: 9
    },
    {
      label: 'hour',
      value: 'hour',
      timeframeLevel: 4
    },
    {
      label: 'minute',
      value: 'minute',
      timeframeLevel: 3
    },
    {
      label: 'second',
      value: 'second',
      timeframeLevel: 2
    }
  ];

  fractionTsMixUnitsDayOfWeekSundayList: FractionTsMixUnitItem[] = [
    {
      label: 'Sunday',
      value: 'sunday',
      timeframeLevel: 5
    },
    {
      label: 'Monday',
      value: 'monday',
      timeframeLevel: 5
    },
    {
      label: 'Tuesday',
      value: 'tuesday',
      timeframeLevel: 5
    },
    {
      label: 'Wednesday',
      value: 'wednesday',
      timeframeLevel: 5
    },
    {
      label: 'Thursday',
      value: 'thursday',
      timeframeLevel: 5
    },
    {
      label: 'Friday',
      value: 'friday',
      timeframeLevel: 5
    },
    {
      label: 'Saturday',
      value: 'saturday',
      timeframeLevel: 5
    }
  ];

  fractionTsMixUnitsDayOfWeekMondayList: FractionTsMixUnitItem[] = [
    {
      label: 'Monday',
      value: 'monday',
      timeframeLevel: 5
    },
    {
      label: 'Tuesday',
      value: 'tuesday',
      timeframeLevel: 5
    },
    {
      label: 'Wednesday',
      value: 'wednesday',
      timeframeLevel: 5
    },
    {
      label: 'Thursday',
      value: 'thursday',
      timeframeLevel: 5
    },
    {
      label: 'Friday',
      value: 'friday',
      timeframeLevel: 5
    },
    {
      label: 'Saturday',
      value: 'saturday',
      timeframeLevel: 5
    },
    {
      label: 'Sunday',
      value: 'sunday',
      timeframeLevel: 5
    }
  ];

  fractionTsLastNextUnitsList: FractionTsUnitItem[] = [];
  fractionTsForUnitsList: FractionTsUnitItem[] = [];
  fractionTsUnitsFullList: FractionTsUnitItem[] = [
    {
      label: 'days',
      value: 'days',
      timeframeLevel: 5
    },
    {
      label: 'weeks',
      value: 'weeks',
      timeframeLevel: 6
    },
    {
      label: 'months',
      value: 'months',
      timeframeLevel: 7
    },
    {
      label: 'quarters',
      value: 'quarters',
      timeframeLevel: 8
    },
    {
      label: 'years',
      value: 'years',
      timeframeLevel: 9
    },
    {
      label: 'hours',
      value: 'hours',
      timeframeLevel: 4
    },
    {
      label: 'minutes',
      value: 'minutes',
      timeframeLevel: 3
    },
    {
      label: 'seconds',
      value: 'seconds',
      timeframeLevel: 2
    }
  ];

  fractionTsLastCompleteOptionsList: FractionTsLastCompleteOptionItem[] = [
    {
      label: 'completed with current',
      value: 'CompleteWithCurrent'
    },
    {
      label: 'completed',
      value: 'Complete'
    }
  ];

  dateStr: string;
  dateToStr: string;

  timeStr: string;
  timeToStr: string;

  constructor(
    private fb: FormBuilder,
    private structQuery: StructQuery,
    private timeService: TimeService,
    private cd: ChangeDetectorRef,
    private dialogService: DialogService,
    private destroyRef: DestroyRef
  ) {}

  ngOnInit() {
    let availableTypes: FractionTsTypeItem[] =
      this.isMetrics === false
        ? this.fractionTsTypesFullList
        : this.fractionTsTypesFullList.filter(
            x =>
              x.operator !== this.fractionOperatorAnd &&
              this.calendarEqualityFractionTypes.includes(x.value)
          );

    availableTypes.forEach(option => {
      if (isUndefined(option.unitLabel)) {
        this.fractionTsTypesList.push(option);
      } else {
        let unitOptions: FractionTypeItem[] =
          option.operator === this.fractionOperatorAnd
            ? this.fractionTsNotOnUnitOptions
            : this.fractionTsOnUnitOptions;

        if (unitOptions.length === 0) {
          this.fractionTsTypesList.push({ ...option, timeframeLevel: 0 });
        }

        unitOptions.push({ ...option, label: option.unitLabel });

        if (this.calendarEqualityFractionTypes.includes(option.value)) {
          let offsetUnitOptions: FractionTypeItem[] =
            option.operator === this.fractionOperatorAnd
              ? this.offsetNotOnUnitOptions
              : this.offsetOnUnitOptions;

          offsetUnitOptions.push({
            ...option,
            label: `${option.unitLabel.toLowerCase()}s`
          });
        }
      }
    });

    let structState = this.structQuery.getValue();

    this.weekdayOptions =
      structState.mproveConfig.weekStart === 'Monday'
        ? this.fractionTsMixUnitsDayOfWeekMondayList
        : this.fractionTsMixUnitsDayOfWeekSundayList;

    this.fractionTsLiteralUnitsList = [
      ...this.fractionTsMixUnitsTempList.filter(x => x.value !== 'second')
    ];

    this.fractionTsAgoFromNowUnitsList = this.fractionTsMixUnitsTempList;

    this.reportOffsetUnitOptions = this.fractionTsAgoFromNowUnitsList.map(
      option => ({
        ...option,
        label: `${option.label}s`
      })
    );

    this.fractionTsLastNextUnitsList = this.fractionTsUnitsFullList;
    this.fractionTsForUnitsList = this.fractionTsUnitsFullList;

    this.resetDates({ useFraction: true });

    this.buildForValueForm();
    this.buildLastValueForm();
    this.buildNextValueForm();

    this.buildTimestampValueForm();
    this.buildFromTimestampValueForm();
    this.buildToTimestampValueForm();

    this.buildMomentAgoFromNowQuantityForm();
    this.buildFromMomentAgoFromNowQuantityForm();
    this.buildToMomentAgoFromNowQuantityForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (isDefined(this.fieldTimeframe)) {
      this.timeSpec = (this.fieldTimeframe + 's') as TimeSpec;
    }

    this.fieldTimeframeLevel = isUndefined(this.timeSpec)
      ? 0
      : this.timeSpec === 'timestamps'
        ? 1
        : this.timeSpec === 'minutes'
          ? 3
          : this.timeSpec === 'hours'
            ? 4
            : this.timeSpec === 'days'
              ? 5
              : this.timeSpec === 'weeks'
                ? 6
                : this.timeSpec === 'months'
                  ? 7
                  : this.timeSpec === 'quarters'
                    ? 8
                    : this.timeSpec === 'years'
                      ? 9
                      : 0;

    if (isDefined(changes.fraction)) {
      let equalityMomentTypes: FractionTsMomentType[] =
        this.getEqualityMomentTypes({ fractionType: this.fraction.type });

      if (isDefined(equalityMomentTypes)) {
        this.fractionTsMomentTypesList = this.fractionTsMomentTypesFullList
          .filter(option => equalityMomentTypes.includes(option.value))
          .map(option =>
            option.value === 'Literal'
              ? { ...option, label: 'on calendar' }
              : option
          );
      } else if (
        timeBoundaryFractionTypes.some(
          candidate =>
            candidate === (changes.fraction.currentValue as Fraction).type
        )
      ) {
        this.fractionTsMomentTypesList =
          this.fractionTsMomentTypesFullList.filter(x =>
            fractionTsMomentTypeValues.includes(x.value)
          );
      } else {
        this.fractionTsMomentTypesList = this.fractionTsMomentTypesFullList;
      }

      this.momentReferenceOptions = this.buildMomentReferenceOptions({
        isRange: false
      });

      this.rangeMomentReferenceOptions = this.buildMomentReferenceOptions({
        isRange: true
      });
    }
  }

  private getEqualityMomentTypes(item: {
    fractionType: FractionType;
  }): FractionTsMomentType[] {
    let { fractionType } = item;

    if (this.dayEqualityFractionTypes.includes(fractionType)) {
      return dayEqualityMomentTypes;
    }

    if (this.calendarEqualityFractionTypes.includes(fractionType)) {
      return calendarEqualityMomentTypes;
    }

    if (
      fractionType === 'TsIsOnTimestamp' ||
      fractionType === 'TsIsNotOnTimestamp'
    ) {
      return timestampEqualityMomentTypes;
    }

    return undefined;
  }

  buildForValueForm() {
    this.tsForValueForm = this.fb.group({
      tsForValue: this.fb.control<string | number>(this.fraction.tsForValue, [
        Validators.required,
        ValidationService.zeroToThreeDigitsIntegerOrEmptyValidator,
        Validators.min(0)
      ])
    });
  }

  buildLastValueForm() {
    this.tsLastValueForm = this.fb.group({
      tsLastValue: this.fb.control<string | number>(this.fraction.tsLastValue, [
        Validators.required,
        ValidationService.zeroToThreeDigitsIntegerOrEmptyValidator,
        Validators.min(0)
      ])
    });
  }

  buildNextValueForm() {
    this.tsNextValueForm = this.fb.group({
      tsNextValue: this.fb.control<string | number>(this.fraction.tsNextValue, [
        Validators.required,
        ValidationService.zeroToThreeDigitsIntegerOrEmptyValidator,
        Validators.min(0)
      ])
    });
  }

  buildTimestampValueForm() {
    this.tsTimestampValueForm = this.fb.group({
      tsTimestampValue: this.fb.control<string>(
        this.fraction.tsTimestampValue,
        [Validators.required, ValidationService.timestampValidator]
      )
    });
  }

  buildFromTimestampValueForm() {
    this.tsFromTimestampValueForm = this.fb.group({
      tsFromTimestampValue: this.fb.control<string>(
        this.fraction.tsFromTimestampValue,
        [Validators.required, ValidationService.timestampValidator]
      )
    });
  }

  buildToTimestampValueForm() {
    this.tsToTimestampValueForm = this.fb.group({
      tsToTimestampValue: this.fb.control<string>(
        this.fraction.tsToTimestampValue,
        [Validators.required, ValidationService.timestampValidator]
      )
    });
  }

  buildMomentAgoFromNowQuantityForm() {
    this.tsMomentAgoFromNowQuantityForm = this.fb.group({
      tsMomentAgoFromNowQuantity: this.fb.control<string | number>(
        this.fraction.tsMomentAgoFromNowQuantity,
        [
          Validators.required,
          ValidationService.zeroToThreeDigitsIntegerOrEmptyValidator,
          Validators.min(0)
        ]
      )
    });
  }

  buildFromMomentAgoFromNowQuantityForm() {
    this.tsFromMomentAgoFromNowQuantityForm = this.fb.group({
      tsFromMomentAgoFromNowQuantity: this.fb.control<string | number>(
        this.fraction.tsFromMomentAgoFromNowQuantity,
        [
          Validators.required,
          ValidationService.zeroToThreeDigitsIntegerOrEmptyValidator,
          Validators.min(0)
        ]
      )
    });
  }

  buildToMomentAgoFromNowQuantityForm() {
    this.tsToMomentAgoFromNowQuantityForm = this.fb.group({
      tsToMomentAgoFromNowQuantity: this.fb.control<string | number>(
        this.fraction.tsToMomentAgoFromNowQuantity,
        [
          Validators.required,
          ValidationService.zeroToThreeDigitsIntegerOrEmptyValidator,
          Validators.min(0)
        ]
      )
    });
  }

  resetDates(item: { useFraction: boolean }) {
    this.resetDateUsingFraction({ useFraction: item.useFraction });
    this.resetDateToUsingFraction({ useFraction: item.useFraction });
  }

  resetDateUsingFraction(item: { useFraction: boolean }) {
    let { useFraction } = item;

    let useNow =
      useFraction === false ||
      (isUndefined(this.fraction.tsDateYear) &&
        isUndefined(this.fraction.tsDateQuarter) &&
        isUndefined(this.fraction.tsDateMonth) &&
        isUndefined(this.fraction.tsDateDay) &&
        isUndefined(this.fraction.tsDateHour) &&
        isUndefined(this.fraction.tsDateMinute));

    let now = new Date();

    let year =
      useNow === true
        ? now.getFullYear()
        : useFraction === true && isDefined(this.fraction.tsDateYear)
          ? this.fraction.tsDateYear
          : 2020;

    let month =
      useNow === true
        ? now.getMonth() + 1
        : useFraction === true &&
            isUndefined(this.fraction.tsDateMonth) &&
            isDefined(this.fraction.tsDateQuarter)
          ? this.fraction.tsDateQuarter === 1
            ? 1
            : this.fraction.tsDateQuarter === 2
              ? 4
              : this.fraction.tsDateQuarter === 3
                ? 7
                : this.fraction.tsDateQuarter === 4
                  ? 10
                  : undefined
          : useFraction === true && isDefined(this.fraction.tsDateMonth)
            ? this.fraction.tsDateMonth
            : 1;

    let day =
      useNow === true
        ? now.getDate()
        : useFraction === true && isDefined(this.fraction.tsDateDay)
          ? this.fraction.tsDateDay
          : 1;

    let hour =
      useNow === true
        ? 0
        : useFraction === true && isDefined(this.fraction.tsDateHour)
          ? this.fraction.tsDateHour
          : 0;

    let minute =
      useNow === true
        ? 0
        : useFraction === true && isDefined(this.fraction.tsDateMinute)
          ? this.fraction.tsDateMinute
          : 0;

    let second = 0;

    let pad = (value: any) => String(value).padStart(2, '0');

    this.dateStr = `${year}-${pad(month)}-${pad(day)}`;
    this.timeStr = `${pad(hour)}:${pad(minute)}:${pad(second)}`;
  }

  resetDateToUsingFraction(item: { useFraction: boolean }) {
    let { useFraction } = item;

    let useNowPlusOneDay =
      useFraction === false ||
      (isUndefined(this.fraction.tsDateToYear) &&
        isUndefined(this.fraction.tsDateToQuarter) &&
        isUndefined(this.fraction.tsDateToMonth) &&
        isUndefined(this.fraction.tsDateToDay) &&
        isUndefined(this.fraction.tsDateToHour) &&
        isUndefined(this.fraction.tsDateToMinute));

    let nowPlusOneDay = new Date();

    nowPlusOneDay.setDate(nowPlusOneDay.getDate() + 1);

    let year =
      useNowPlusOneDay === true
        ? nowPlusOneDay.getFullYear()
        : useFraction === true && isDefined(this.fraction.tsDateToYear)
          ? this.fraction.tsDateToYear
          : 2020;

    let month =
      useNowPlusOneDay === true
        ? nowPlusOneDay.getMonth() + 1
        : useFraction === true &&
            isUndefined(this.fraction.tsDateToMonth) &&
            isDefined(this.fraction.tsDateToQuarter)
          ? this.fraction.tsDateToQuarter === 1
            ? 1
            : this.fraction.tsDateToQuarter === 2
              ? 4
              : this.fraction.tsDateToQuarter === 3
                ? 7
                : this.fraction.tsDateToQuarter === 4
                  ? 10
                  : undefined
          : useFraction === true && isDefined(this.fraction.tsDateToMonth)
            ? this.fraction.tsDateToMonth
            : 1;

    let day =
      useNowPlusOneDay === true
        ? nowPlusOneDay.getDate()
        : useFraction === true && isDefined(this.fraction.tsDateToDay)
          ? this.fraction.tsDateToDay
          : 1;

    let hour =
      useNowPlusOneDay === true
        ? 0
        : useFraction === true && isDefined(this.fraction.tsDateToHour)
          ? this.fraction.tsDateToHour
          : 0;

    let minute =
      useNowPlusOneDay === true
        ? 0
        : useFraction === true && isDefined(this.fraction.tsDateToMinute)
          ? this.fraction.tsDateToMinute
          : 0;

    let second = 0;

    let pad = (value: any) => String(value).padStart(2, '0');

    this.dateToStr = `${year}-${pad(month)}-${pad(day)}`;
    this.timeToStr = `${pad(hour)}:${pad(minute)}:${pad(second)}`;
  }

  reportTimeValue(item: { field: ReportTimeField }): string {
    let { field } = item;

    let value: string = this.fraction[field];

    return value;
  }

  get equalityUnitOptions(): FractionTypeItem[] {
    let fractionType: FractionType = this.fraction.type;

    if (
      this.fractionTsOnUnitOptions.some(option => option.value === fractionType)
    ) {
      return this.fractionTsOnUnitOptions;
    }

    if (
      this.fractionTsNotOnUnitOptions.some(
        option => option.value === fractionType
      )
    ) {
      return this.fractionTsNotOnUnitOptions;
    }

    return undefined;
  }

  get timeOperatorValue(): FractionType {
    let value: FractionType =
      this.equalityUnitOptions?.[0]?.value ?? this.fraction.type;

    return value;
  }

  get reportTimeMatchOption(): ReportTimeMatchOption {
    if (this.isMetrics !== true || isUndefined(this.equalityUnitOptions)) {
      return undefined;
    }

    let value: MomentReferenceOption['value'] = this.momentReferenceValue({
      field: 'tsMomentType'
    });

    let option: ReportTimeMatchOption = this.reportTimeFilterOptions.find(
      (candidate): candidate is ReportTimeMatchOption =>
        candidate.kind === 'match' && candidate.value === value
    );

    return option;
  }

  get reportTimeFilterValue(): ReportTimeFilterOption['value'] {
    let value: ReportTimeFilterOption['value'] =
      this.reportTimeMatchOption?.value ?? this.fraction.type;

    return value;
  }

  selectReportTimeFilter(item: { value: string }): void {
    let { value } = item;

    let option: ReportTimeFilterOption = this.reportTimeFilterOptions.find(
      candidate => candidate.value === value
    );

    if (isUndefined(option)) {
      return;
    }

    if (option.kind === 'operator') {
      this.typeChange({ value: option.value });
    } else {
      let fractionType: FractionType =
        option.isDayOnly === true || isUndefined(this.reportTimeMatchOption)
          ? 'TsIsOnDay'
          : this.fraction.type;

      this.typeChange({ value: fractionType, momentReference: option.value });
    }
  }

  get offsetEqualityUnitOptions(): FractionTypeItem[] {
    let options: FractionTypeItem[] =
      this.equalityUnitOptions === this.fractionTsNotOnUnitOptions
        ? this.offsetNotOnUnitOptions
        : this.offsetOnUnitOptions;

    return options;
  }

  private buildMomentReferenceOptions(item: {
    isRange: boolean;
  }): MomentReferenceOption[] {
    let { isRange } = item;

    let isDayEquality: boolean = this.dayEqualityFractionTypes.includes(
      this.fraction.type
    );

    let isTimeBoundary: boolean = this.timeBoundaryFractionTypes.includes(
      this.fraction.type
    );

    let isWeekdaySupported = isRange || isDayEquality || isTimeBoundary;

    const offsetLabel = 'relative';

    let options: MomentReferenceOption[] =
      this.fractionTsMomentTypesList.flatMap(
        (option): MomentReferenceOption[] => {
          if (!isRange && option.value === 'FromNow') {
            return [];
          }

          if (!isRange && option.value === 'Ago') {
            return [
              {
                label: `${offsetLabel} ... ago / from now`,
                name: offsetLabel,
                value: offsetMomentReference
              }
            ];
          }

          if (isWeekdaySupported && option.value === 'Last') {
            return [
              option,
              {
                label: 'last day of week',
                value: lastWeekdayMomentReference
              }
            ];
          }

          if (isWeekdaySupported && option.value === 'Next') {
            return [
              option,
              {
                label: 'next day of week',
                value: nextWeekdayMomentReference
              }
            ];
          }

          return [option];
        }
      );

    return options;
  }

  isWeekdayReference(item: { field: MomentTypeField }): boolean {
    let { field } = item;

    let momentType: FractionTsMomentType = this.fraction[field];

    let unit: FractionTsMixUnit =
      this.fraction[momentUnitFieldByTypeField[field]];

    let isWeekday: boolean = this.weekdayOptions.some(
      option => option.value === unit
    );

    let isAdjacentPeriod: boolean =
      this.adjacentPeriodMomentTypes.includes(momentType);

    let isWeekdayReference: boolean = isWeekday && isAdjacentPeriod;

    return isWeekdayReference;
  }

  momentReferenceValue(item: {
    field: MomentTypeField;
  }): MomentReferenceOption['value'] {
    let { field } = item;

    let momentType: FractionTsMomentType = this.fraction[field];
    let isOffset: boolean = this.offsetMomentTypes.includes(momentType);

    let value: MomentReferenceOption['value'] =
      field === 'tsMomentType' && isOffset
        ? offsetMomentReference
        : this.isWeekdayReference({ field: field })
          ? momentType === 'Last'
            ? lastWeekdayMomentReference
            : nextWeekdayMomentReference
          : momentType;

    return value;
  }

  selectMomentReference(item: { field: MomentTypeField; value: string }): void {
    let { field, value } = item;

    let options: MomentReferenceOption[] =
      field === 'tsMomentType'
        ? this.momentReferenceOptions
        : this.rangeMomentReferenceOptions;

    let option: MomentReferenceOption = options.find(
      candidate => candidate.value === value
    );

    if (isUndefined(option)) {
      return;
    }

    this.setMomentReference({ field: field, value: option.value });

    switch (field) {
      case 'tsMomentType':
        this.momentChange();
        break;
      case 'tsFromMomentType':
        this.betweenFromMomentChange();
        break;
      case 'tsToMomentType':
        this.betweenToMomentChange();
        break;
    }
  }

  private setMomentReference(item: {
    field: MomentTypeField;
    value: MomentReferenceOption['value'];
  }): void {
    let { field, value } = item;

    let unitField: (typeof momentUnitFieldByTypeField)[MomentTypeField] =
      momentUnitFieldByTypeField[field];

    if (
      value === lastWeekdayMomentReference ||
      value === nextWeekdayMomentReference
    ) {
      if (!this.isWeekdayReference({ field: field })) {
        this.fraction[unitField] = this.weekdayOptions[0].value;
      }

      this.fraction[field] =
        value === lastWeekdayMomentReference ? 'Last' : 'Next';
    } else {
      this.fraction[field] = value === offsetMomentReference ? 'Ago' : value;

      let unit: FractionTsMixUnit = this.fraction[unitField];

      if (
        this.fraction[field] === 'Now' ||
        this.fraction[field] === 'Timestamp'
      ) {
        this.fraction[unitField] = undefined;
      } else if (
        this.fractionTsMixUnitsTempList.findIndex(
          option => option.value === unit
        ) < 0
      ) {
        this.fraction[unitField] = 'day';
      }
    }
  }

  selectTimeOperator(item: { value: string }): void {
    let { value } = item;

    let option: FractionTypeItem = this.fractionTsTypesList.find(
      candidate => candidate.value === value
    );

    if (isUndefined(option)) {
      return;
    }

    let unit: FractionTypeItem = this.equalityUnitOptions?.find(
      candidate => candidate.value === this.fraction.type
    );

    let nextUnitOptions: FractionTypeItem[] =
      option.operator === this.fractionOperatorAnd
        ? this.fractionTsNotOnUnitOptions
        : this.fractionTsOnUnitOptions;

    let nextUnit: FractionTypeItem =
      nextUnitOptions[0]?.value === option.value && isDefined(unit)
        ? nextUnitOptions.find(candidate => candidate.label === unit.label)
        : undefined;

    this.typeChange({ value: nextUnit?.value ?? option.value });
  }

  editReportTimeValue(item: {
    control: FormControl<string> | FormControl<string | number>;
    field: ReportTimeValueField;
    label: string;
    testId: string;
  }): void {
    let { control, field, label, testId } = item;

    let fraction: Fraction = this.fraction;

    let data: ReportTimeValueDialogData = {
      label: label,
      testId: testId,
      isNumeric:
        field !== 'tsTimestampValue' &&
        field !== 'tsFromTimestampValue' &&
        field !== 'tsToTimestampValue',
      control: new FormControl(String(control.value ?? ''), {
        nonNullable: true,
        validators: control.validator
      })
    };

    let dialog: DialogRef<ReportTimeValueDialogData, string> =
      this.dialogService.open(this.reportTimeValueDialog, {
        enableClose: { escape: true, backdrop: false },
        closeButton: false,
        width: 'min(100%, 480px)',
        data: data
      });

    dialog.afterClosed$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(value => {
        if (isUndefined(value) || this.fraction !== fraction) {
          return;
        }

        control.setValue(value);

        this.commitReportTimeValue({ field: field });
        this.cd.markForCheck();
      });
  }

  saveReportTimeValue(item: {
    dialog: DialogRef<ReportTimeValueDialogData, string>;
  }): void {
    let { dialog } = item;

    let control: FormControl<string> = dialog.data.control;

    let value: string = control.value.trim();

    control.setValue(value);
    control.markAsTouched();

    if (control.valid) {
      dialog.close(value);
    }
  }

  private commitReportTimeValue(item: { field: ReportTimeValueField }): void {
    let { field } = item;

    switch (field) {
      case 'tsTimestampValue':
        this.timestampValueBlur();
        break;
      case 'tsFromTimestampValue':
        this.betweenFromTimestampValueBlur();
        break;
      case 'tsToTimestampValue':
        this.betweenToTimestampValueBlur();
        break;
      case 'tsMomentAgoFromNowQuantity':
        this.agoFromNowQuantityBlur();
        break;
      case 'tsFromMomentAgoFromNowQuantity':
        this.betweenFromMomentAgoFromNowQuantityBlur();
        break;
      case 'tsToMomentAgoFromNowQuantity':
        this.betweenToMomentAgoFromNowQuantityBlur();
        break;
      case 'tsForValue':
        this.forValueBlur();
        break;
      case 'tsLastValue':
        this.lastValueBlur();
        break;
      case 'tsNextValue':
        this.nextValueBlur();
        break;
    }
  }

  selectReportTimeOption<Field extends ReportTimeField>(item: {
    field: Field;
    value: string;
    options: { value: Fraction[Field] }[];
  }): void {
    let { field, value, options } = item;

    if (field === 'type') {
      let unit: FractionTypeItem = this.equalityUnitOptions?.find(
        candidate => candidate.value === value
      );

      if (isDefined(unit)) {
        this.typeChange({ value: unit.value });
      }

      return;
    }

    let option: { value: Fraction[Field] } = options.find(
      candidate => candidate.value === value
    );

    if (isUndefined(option)) {
      return;
    }

    this.fraction[field] = option.value;

    switch (field) {
      case 'tsMomentType':
        this.offsetChange();
        break;
      case 'tsMomentUnit':
        if (this.offsetMomentTypes.includes(this.fraction.tsMomentType)) {
          this.offsetChange();
        } else {
          this.onUnitChange();
        }
        break;
      case 'tsFromMomentUnit':
        if (this.offsetMomentTypes.includes(this.fraction.tsFromMomentType)) {
          this.betweenFromMomentAgoFromNowUnitChange();
        } else {
          this.betweenFromUnitChange();
        }
        break;
      case 'tsToMomentUnit':
        if (this.offsetMomentTypes.includes(this.fraction.tsToMomentType)) {
          this.betweenToMomentAgoFromNowUnitChange();
        } else {
          this.betweenToUnitChange();
        }
        break;
      case 'tsForUnit':
        this.tsForUnitChange();
        break;
      case 'tsLastUnit':
        this.lastUnitChange();
        break;
      case 'tsLastCompleteOption':
        this.lastCompleteOptionChange();
        break;
      case 'tsNextUnit':
        this.nextUnitChange();
        break;
    }
  }

  typeChange(item: {
    value: FractionType;
    momentReference?: MomentReferenceOption['value'];
  }): void {
    let { value: fractionType, momentReference } = item;

    let previousMomentType: FractionTsMomentType = this.fraction.tsMomentType;

    let previousWeekday: FractionTsMixUnit = this.isWeekdayReference({
      field: 'tsMomentType'
    })
      ? this.fraction.tsMomentUnit
      : undefined;

    let nextEqualityMomentTypes: FractionTsMomentType[] =
      this.getEqualityMomentTypes({ fractionType: fractionType });

    let isCompatibleMomentType: boolean =
      nextEqualityMomentTypes?.includes(previousMomentType) === true;

    let isPreservingMoment: boolean =
      isDefined(this.equalityUnitOptions) && isCompatibleMomentType;

    this.fraction.type = fractionType;

    if (!isPreservingMoment) {
      this.resetDates({ useFraction: false });
    }

    switch (fractionType) {
      case 'TsIsAnyValue': {
        break;
      }

      case 'TsIsInLast':
      case 'TsIsNotInLast': {
        this.fraction.tsLastValue = 5;
        this.fraction.tsLastUnit = 'days';
        this.fraction.tsLastCompleteOption = 'CompleteWithCurrent';
        break;
      }

      case 'TsIsOnDay':
      case 'TsIsNotOnDay': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = previousWeekday ?? 'day';
        break;
      }

      case 'TsIsOnWeek':
      case 'TsIsNotOnWeek': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'week';

        this.dateStr = this.timeService.getWeekStartDate({
          dateValue: this.dateStr
        });
        break;
      }

      case 'TsIsOnMonth':
      case 'TsIsNotOnMonth': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'month';
        break;
      }

      case 'TsIsOnQuarter':
      case 'TsIsNotOnQuarter': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'quarter';

        this.dateStr = this.timeService.getQuarterStartDate({
          dateValue: this.dateStr
        });
        break;
      }

      case 'TsIsOnYear':
      case 'TsIsNotOnYear': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'year';
        break;
      }

      case 'TsIsInNext':
      case 'TsIsNotInNext': {
        this.fraction.tsNextValue = 5;
        this.fraction.tsNextUnit = 'days';
        break;
      }

      case 'TsIsAfter': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'day';
        break;
      }

      case 'TsIsStarting': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'day';
        break;
      }

      case 'TsIsBeginFor':
      case 'TsIsNotBeginFor': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'day';

        this.fraction.tsForValue = 1;
        this.fraction.tsForUnit = 'weeks';
        break;
      }

      case 'TsIsBetween':
      case 'TsIsNotBetween': {
        this.fraction.tsFromMomentType = 'Literal';
        this.fraction.tsFromMomentAgoFromNowQuantity = 1;
        this.fraction.tsFromMomentUnit = 'day';

        this.fraction.tsToMomentType = 'Literal';
        this.fraction.tsToMomentAgoFromNowQuantity = 1;
        this.fraction.tsToMomentUnit = 'day';
        break;
      }

      case 'TsIsBefore': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'day';
        break;
      }

      case 'TsIsThrough': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'day';
        break;
      }

      case 'TsIsOnHour':
      case 'TsIsNotOnHour': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'hour';
        break;
      }

      case 'TsIsOnMinute':
      case 'TsIsNotOnMinute': {
        this.fraction.tsMomentType = 'Literal';
        this.fraction.tsMomentUnit = 'minute';
        break;
      }

      case 'TsIsOnTimestamp':
      case 'TsIsNotOnTimestamp': {
        this.fraction.tsMomentType = 'Timestamp';
        this.fraction.tsMomentUnit = undefined; // for getMomentStr

        if (!isPreservingMoment) {
          this.fraction.tsTimestampValue = this.timeService.getTimestampUtc();
        }

        break;
      }

      case 'TsIsNull':
      case 'TsIsNotNull': {
        break;
      }
    }

    if (isPreservingMoment) {
      this.fraction.tsMomentType = previousMomentType;
    }

    if (isDefined(momentReference)) {
      this.setMomentReference({
        field: 'tsMomentType',
        value: momentReference
      });

      if (momentReference === offsetMomentReference) {
        this.fraction.tsMomentAgoFromNowQuantity = 1;
        this.tsMomentAgoFromNowQuantityForm.controls.tsMomentAgoFromNowQuantity.setValue(
          1
        );
      }
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    if (
      this.fraction.type === 'TsIsInLast' ||
      this.fraction.type === 'TsIsNotInLast'
    ) {
      this.tsLastValueForm.controls['tsLastValue'].setValue(
        this.fraction.tsLastValue
      );
    }

    if (
      this.fraction.type === 'TsIsInNext' ||
      this.fraction.type === 'TsIsNotInNext'
    ) {
      this.tsNextValueForm.controls['tsNextValue'].setValue(
        this.fraction.tsNextValue
      );
    }

    if (
      this.fraction.type === 'TsIsBeginFor' ||
      this.fraction.type === 'TsIsNotBeginFor'
    ) {
      this.tsForValueForm.controls['tsForValue'].setValue(
        this.fraction.tsForValue
      );
    }

    if (
      this.fraction.type === 'TsIsOnTimestamp' ||
      this.fraction.type === 'TsIsNotOnTimestamp'
    ) {
      this.tsTimestampValueForm.controls['tsTimestampValue'].setValue(
        this.fraction.tsTimestampValue
      );
    }

    this.emitFractionUpdate();
  }

  dateValueChanged(item: { value: string; isEnd?: boolean }): void {
    let { value, isEnd } = item;

    if (isEnd) {
      this.dateToStr = value;
    } else {
      this.dateStr = value;
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  timeValueChanged(item: { value: string; isEnd?: boolean }): void {
    let { value, isEnd } = item;

    if (isEnd === true) {
      this.timeToStr = value;
    } else {
      this.timeStr = value;
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  lastValueBlur() {
    let value = this.tsLastValueForm.controls['tsLastValue'].value;

    if (Number(value) === this.fraction.tsLastValue) {
      return;
    }

    this.fraction.tsLastValue = Number(value);

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  lastUnitChange() {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  lastCompleteOptionChange() {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  nextValueBlur() {
    let value = this.tsNextValueForm.controls['tsNextValue'].value;

    if (Number(value) === this.fraction.tsNextValue) {
      return;
    }

    this.fraction.tsNextValue = Number(value);

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  nextUnitChange() {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  momentChange() {
    if (this.fraction.tsMomentType === 'Timestamp') {
      this.fraction.tsTimestampValue = this.timeService.getTimestampUtc();
    }

    if (
      offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsMomentType
      )
    ) {
      this.fraction.tsMomentAgoFromNowQuantity = 1;
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    if (
      offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsMomentType
      )
    ) {
      this.tsMomentAgoFromNowQuantityForm.controls[
        'tsMomentAgoFromNowQuantity'
      ].setValue(this.fraction.tsMomentAgoFromNowQuantity);
    }

    if (this.fraction.tsMomentType === 'Timestamp') {
      this.tsTimestampValueForm.controls['tsTimestampValue'].setValue(
        this.fraction.tsTimestampValue
      );
    }

    this.emitFractionUpdate();
  }

  betweenFromMomentChange() {
    if (this.fraction.tsFromMomentType === 'Timestamp') {
      this.fraction.tsFromTimestampValue = this.timeService.getTimestampUtc();
    }

    if (
      offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsFromMomentType
      )
    ) {
      this.fraction.tsFromMomentAgoFromNowQuantity = 1;
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    if (
      offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsFromMomentType
      )
    ) {
      this.tsFromMomentAgoFromNowQuantityForm.controls[
        'tsFromMomentAgoFromNowQuantity'
      ].setValue(this.fraction.tsFromMomentAgoFromNowQuantity);
    }

    if (this.fraction.tsFromMomentType === 'Timestamp') {
      this.tsFromTimestampValueForm.controls['tsFromTimestampValue'].setValue(
        this.fraction.tsFromTimestampValue
      );
    }

    this.emitFractionUpdate();
  }

  betweenToMomentChange() {
    if (this.fraction.tsToMomentType === 'Timestamp') {
      this.fraction.tsToTimestampValue = this.timeService.getTimestampUtc();
    }

    if (
      offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsToMomentType
      )
    ) {
      this.fraction.tsToMomentAgoFromNowQuantity = 1;
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    if (
      offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsToMomentType
      )
    ) {
      this.tsToMomentAgoFromNowQuantityForm.controls[
        'tsToMomentAgoFromNowQuantity'
      ].setValue(this.fraction.tsToMomentAgoFromNowQuantity);
    }

    if (this.fraction.tsToMomentType === 'Timestamp') {
      this.tsToTimestampValueForm.controls['tsToTimestampValue'].setValue(
        this.fraction.tsToTimestampValue
      );
    }

    this.emitFractionUpdate();
  }

  onUnitChange() {
    if (this.fraction.tsMomentUnit === 'week') {
      this.dateStr = this.timeService.getWeekStartDate({
        dateValue: this.dateStr
      });
    } else if (this.fraction.tsMomentUnit === 'quarter') {
      this.dateStr = this.timeService.getQuarterStartDate({
        dateValue: this.dateStr
      });
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenFromUnitChange() {
    if (this.fraction.tsFromMomentUnit === 'week') {
      this.dateStr = this.timeService.getWeekStartDate({
        dateValue: this.dateStr
      });
    } else if (this.fraction.tsFromMomentUnit === 'quarter') {
      this.dateStr = this.timeService.getQuarterStartDate({
        dateValue: this.dateStr
      });
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenToUnitChange() {
    if (this.fraction.tsToMomentUnit === 'week') {
      this.dateToStr = this.timeService.getWeekStartDate({
        dateValue: this.dateToStr
      });
    } else if (this.fraction.tsToMomentUnit === 'quarter') {
      this.dateToStr = this.timeService.getQuarterStartDate({
        dateValue: this.dateToStr
      });
    }

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  timestampValueBlur() {
    let value = this.tsTimestampValueForm.controls['tsTimestampValue'].value;

    if (value === this.fraction.tsTimestampValue) {
      return;
    }

    this.fraction.tsTimestampValue = value;

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenFromTimestampValueBlur() {
    let value =
      this.tsFromTimestampValueForm.controls['tsFromTimestampValue'].value;

    if (value === this.fraction.tsFromTimestampValue) {
      return;
    }

    this.fraction.tsFromTimestampValue = value;

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenToTimestampValueBlur() {
    let value =
      this.tsToTimestampValueForm.controls['tsToTimestampValue'].value;

    if (value === this.fraction.tsToTimestampValue) {
      return;
    }

    this.fraction.tsToTimestampValue = value;

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  agoFromNowQuantityBlur() {
    let value =
      this.tsMomentAgoFromNowQuantityForm.controls['tsMomentAgoFromNowQuantity']
        .value;

    if (Number(value) === this.fraction.tsMomentAgoFromNowQuantity) {
      return;
    }

    this.fraction.tsMomentAgoFromNowQuantity = Number(value);

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenFromMomentAgoFromNowQuantityBlur() {
    let value =
      this.tsFromMomentAgoFromNowQuantityForm.controls[
        'tsFromMomentAgoFromNowQuantity'
      ].value;

    if (Number(value) === this.fraction.tsFromMomentAgoFromNowQuantity) {
      return;
    }

    this.fraction.tsFromMomentAgoFromNowQuantity = Number(value);

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenToMomentAgoFromNowQuantityBlur() {
    let value =
      this.tsToMomentAgoFromNowQuantityForm.controls[
        'tsToMomentAgoFromNowQuantity'
      ].value;

    if (Number(value) === this.fraction.tsToMomentAgoFromNowQuantity) {
      return;
    }

    this.fraction.tsToMomentAgoFromNowQuantity = Number(value);

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  offsetChange(): void {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenFromMomentAgoFromNowUnitChange() {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  betweenToMomentAgoFromNowUnitChange() {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  forValueBlur() {
    let value = this.tsForValueForm.controls['tsForValue'].value;

    if (Number(value) === this.fraction.tsForValue) {
      return;
    }

    this.fraction.tsForValue = Number(value);

    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  tsForUnitChange() {
    this.fraction = this.timeService.buildFraction({
      fraction: this.fraction,
      dateStr: this.dateStr,
      timeStr: this.timeStr,
      dateToStr: this.dateToStr,
      timeToStr: this.timeToStr
    });

    this.emitFractionUpdate();
  }

  emitFractionUpdate() {
    if (
      (pastRangeFractionTypes.some(
        candidate => candidate === this.fraction.type
      ) &&
        this.tsLastValueForm.valid === false) ||
      (futureRangeFractionTypes.some(
        candidate => candidate === this.fraction.type
      ) &&
        this.tsNextValueForm.valid === false) ||
      (durationRangeFractionTypes.some(
        candidate => candidate === this.fraction.type
      ) &&
        this.tsForValueForm.valid === false) ||
      (this.fraction.tsMomentType === 'Timestamp' &&
        this.tsTimestampValueForm.valid === false) ||
      (offsetMomentTypes.some(
        candidate => candidate === this.fraction.tsMomentType
      ) &&
        this.tsMomentAgoFromNowQuantityForm.valid === false) ||
      (betweenRangeFractionTypes.some(
        candidate => candidate === this.fraction.type
      ) &&
        ((this.fraction.tsFromMomentType === 'Timestamp' &&
          this.tsFromTimestampValueForm.valid === false) ||
          (this.fraction.tsToMomentType === 'Timestamp' &&
            this.tsToTimestampValueForm.valid === false) ||
          (offsetMomentTypes.some(
            candidate => candidate === this.fraction.tsFromMomentType
          ) &&
            this.tsFromMomentAgoFromNowQuantityForm.valid === false) ||
          (offsetMomentTypes.some(
            candidate => candidate === this.fraction.tsToMomentType
          ) &&
            this.tsToMomentAgoFromNowQuantityForm.valid === false)))
    ) {
      return;
    }

    this.fractionUpdate.emit({
      fraction: this.fraction,
      fractionIndex: this.fractionIndex
    });
  }
}
