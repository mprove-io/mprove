import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  HostListener,
  Input,
  inject,
  OnDestroy,
  OnInit,
  Output,
  ViewChild
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import {
  BehaviorSubject,
  debounceTime,
  distinctUntilChanged,
  filter,
  type Observable,
  Subscription,
  switchMap,
  take,
  takeUntil
} from 'rxjs';
import { finalize, tap } from 'rxjs/operators';
import { MyRegex } from '#common/classes/my-regex/my-regex';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import type { ToBackendSuggestDimensionValuesOutput } from '#common/types/backend/routes/mconfigs/suggest-dimension-values/suggest-dimension-values-output';
import type { ToBackendSuggestDimensionValuesRequest } from '#common/types/backend/routes/mconfigs/suggest-dimension-values/suggest-dimension-values-request';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionControl } from '#common/types/blockml/parts/fraction/fraction-control';
import type { EventFractionUpdate } from '#common/types/front/fraction/event-fraction-update';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import { ApiService } from '#front/app/services/api.service';
import type { ApiResponseForRoute } from '#front/app/types/api-response-for-route';
import {
  type FractionValueSuggestion,
  PARAMETER_VALUE_DIALOG
} from '../fraction-value-input/fraction-value-input.component';

@Component({
  standalone: false,
  selector: 'm-store-fraction-input',
  templateUrl: 'store-fraction-input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoreFractionInputComponent implements OnInit, OnDestroy {
  readonly isValueDialogEnabled =
    inject(PARAMETER_VALUE_DIALOG, { optional: true }) === true;

  @ViewChild('fractioInputValueSelect', { static: false })
  fractioInputValueSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.fractioInputValueSelectElement?.close();
  }

  defaultStringValue = 'abc';

  isStoreSuggestEnabled = false; // experimental

  @Input() suggestModelDimension: string;
  @Input() structId: string;
  @Input() chartId: string;
  @Input() dashboardId: string;
  @Input() reportId: string;
  @Input() rowId: string;

  @Input() fraction: Fraction;
  @Input() isFirst: boolean;
  @Input() fractionIndex: number;
  @Input() isDisabled: boolean;
  @Input() fractionControl: FractionControl;

  @Output() fractionUpdate = new EventEmitter<EventFractionUpdate>();

  fractionForm: FormGroup<{
    inputValue: FormControl<string>;
  }>;

  loading = false;
  items: FractionValueSuggestion[] = [];
  searchInput$ = new BehaviorSubject<string>('');

  searchValue: string;

  searchSubscription: Subscription;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private navQuery: NavQuery,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.buildFractionForm();
  }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  onCloseSelect() {
    this.searchValue = '';
    this.items = [];

    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  onOpenSelect() {
    this.searchSubscription?.unsubscribe();

    if (
      this.isStoreSuggestEnabled === true &&
      isDefined(this.suggestModelDimension) &&
      (this.fraction.type === 'StringIsEqualTo' ||
        this.fraction.type === 'StringIsNotEqualTo')
    ) {
      let reg = MyRegex.CAPTURE_SUGGEST_MODEL_FIELD_G();

      let r = reg.exec(this.suggestModelDimension);

      let modelId = r[1];
      let fieldId = r[2];

      this.searchSubscription = this.searchInput$
        .pipe(
          distinctUntilChanged(), // Only trigger if the input has changed
          debounceTime(300), // Wait 300 ms after user stops typing
          switchMap(term => {
            this.loading = true;
            this.cd.detectChanges();

            let nav: NavState = this.navQuery.getValue();

            let payload: ToBackendSuggestDimensionValuesRequest['input'] = {
              projectId: nav.projectId,
              repoId: nav.repoId,
              branchId: nav.branchId,
              envId: nav.envId,
              structId: this.structId,
              modelId: modelId,
              fieldId: fieldId,
              chartId: this.chartId,
              dashboardId: this.dashboardId,
              reportId: this.reportId,
              rowId: this.rowId,
              term: term,
              cellMetricsStartDateMs: undefined,
              cellMetricsEndDateMs: undefined
            };

            let suggestion: Observable<
              ApiResponseForRoute<'api/ToBackendSuggestDimensionValues'>
            > = this.apiService
              .req({
                route: 'api/ToBackendSuggestDimensionValues',
                payload: payload
              })
              .pipe(
                takeUntil(
                  this.searchInput$.pipe(filter(nextTerm => nextTerm !== term))
                ),
                tap(resp => {
                  if (resp.type !== 'Success') {
                    return;
                  }

                  let output: ToBackendSuggestDimensionValuesOutput =
                    resp.output;

                  if (isDefined(output.errorMessage)) {
                    this.items = isDefinedAndNotEmpty(this.searchValue)
                      ? [
                          { id: 0, name: this.searchValue },
                          {
                            id: 1,
                            name: 'Error: Suggest Values Failed',
                            errorMessage: output.errorMessage,
                            disabled: true
                          }
                        ]
                      : [
                          {
                            id: 0,
                            name: 'Error: Suggest Values Failed',
                            errorMessage: output.errorMessage,
                            disabled: true
                          }
                        ];
                  } else if (isDefined(output.matchedValuesMessage)) {
                    this.items = isDefinedAndNotEmpty(this.searchValue)
                      ? [
                          { id: 0, name: this.searchValue },
                          {
                            id: 1,
                            name: output.matchedValuesMessage,
                            disabled: true
                          }
                        ]
                      : [
                          {
                            id: 0,
                            name: output.matchedValuesMessage,
                            disabled: true
                          }
                        ];
                  } else {
                    this.items = (output.matchedValues ?? []).map((x, i) => ({
                      id: i,
                      name: x.value
                    }));

                    if (isDefinedAndNotEmpty(this.searchValue)) {
                      let searchValueLc: string =
                        this.searchValue.toLowerCase();

                      if (
                        this.items.findIndex(
                          item => item.name?.toLowerCase() === searchValueLc
                        ) < 0
                      ) {
                        this.items = [
                          { id: 0, name: this.searchValue },
                          ...this.items.map(item => ({
                            ...item,
                            id: item.id + 1
                          }))
                        ];
                      }
                    }
                  }
                }),
                take(1),
                finalize(() => {
                  this.loading = false;
                  this.cd.detectChanges();
                })
              );

            return suggestion;
          })
        )
        .subscribe();
    }
  }

  buildFractionForm() {
    this.fractionForm = this.fb.group({
      inputValue: this.fb.control<string>(
        this.fractionControl.value,
        Validators.compose([Validators.required, Validators.maxLength(255)])
      )
    });
  }

  inputValueSearch(searchObj: any) {
    this.searchValue = searchObj.term;
  }

  inputValueChange(item: { name: string }) {
    let { name } = item;

    (document.activeElement as HTMLElement).blur();

    let newControl = makeCopy(this.fractionControl);

    newControl.value = name;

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

  emitFractionUpdate() {
    this.fractionUpdate.emit({
      fraction: this.fraction,
      fractionIndex: this.fractionIndex
    });
  }

  inputValueBlur() {
    let value = this.fractionForm.controls['inputValue'].value;

    if (value !== this.fractionControl.value) {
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

      if (this.fractionForm.valid) {
        this.emitFractionUpdate();
      }
    }
  }
}
