import { Component, Input, type OnChanges } from '@angular/core';
import { MALLOY_FILTER_ANY, TRIPLE_UNDERSCORE } from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionControl } from '#common/types/blockml/parts/fraction/fraction-control';
import type { FractionLogic } from '#common/types/blockml/parts/fraction/fraction-logic';
import type { FractionSubTypeOption } from '#common/types/blockml/parts/fraction/fraction-sub-type-option';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';
import type { Parameter } from '#common/types/blockml/parts/report/row/parameter';
import type { RowChange } from '#common/types/blockml/parts/report/row/row-change';
import type { Extend } from '#common/types/extend';
import type { EventFractionUpdate } from '#common/types/front/fraction/event-fraction-update';
import type { DataRow } from '#common/types/front/report/row/data-row';
import { getFractionTypeForAny } from '#front/app/functions/get-fraction-type-for-any';
import { getParameterLabel } from '#front/app/functions/get-parameter-label';
import { ModelsQuery } from '#front/app/queries/models.query';
import { ReportService } from '#front/app/services/report.service';
import { PARAMETER_VALUE_DIALOG } from '../../shared/fraction/fraction-value-input/fraction-value-input.component';

type ParameterField = Extend<
  ReportField,
  { required?: boolean; listen?: string; source?: string; timeframe?: string }
>;

@Component({
  standalone: false,
  selector: 'm-report-filters',
  templateUrl: './report-filters.component.html',
  providers: [{ provide: PARAMETER_VALUE_DIALOG, useValue: true }]
})
export class ReportFiltersComponent implements OnChanges {
  @Input()
  report: ReportX;

  @Input()
  row?: DataRow;

  fields: ParameterField[] = [];

  readonly getParameterLabel = getParameterLabel;

  constructor(
    private reportService: ReportService,
    private modelsQuery: ModelsQuery
  ) {}

  ngOnChanges(): void {
    let mconfig = this.row?.mconfig;

    if (isUndefined(this.row)) {
      this.fields = this.report.fields;

      return;
    }

    this.fields = (mconfig?.extendedFilters ?? []).flatMap(filter => {
      let parameter: Parameter = this.row.parameters.find(
        candidate => candidate.apply_to === filter.fieldId
      );

      if (isUndefined(parameter)) {
        return [];
      }

      let field: ModelField = filter.field;
      let isStore: boolean = mconfig.modelType === 'Store';

      let parameterField: ParameterField = {
        id: filter.fieldId,
        hidden: field.hidden,
        source: field.topLabel,
        label: field.groupLabel
          ? `${field.groupLabel} - ${field.label}`
          : field.label,
        fractions: filter.fractions,
        maxFractions: field.maxFractions,
        result: field.result,
        suggestModelDimension: field.suggestModelDimension,
        storeModel: isStore ? mconfig.modelId : undefined,
        storeResult: isStore ? field.result : undefined,
        storeFilter:
          isStore && field.fieldClass === 'filter' ? field.id : undefined,
        required: field.required,
        listen: parameter.listen,
        timeframe: field.timeframe
      };

      return [parameterField];
    });
  }

  fractionUpdate(item: {
    field: ParameterField;
    event: EventFractionUpdate;
  }): void {
    let { field, event } = item;

    let fractions: Fraction[] = field.fractions.map((fraction, index) =>
      index === event.fractionIndex ? event.fraction : fraction
    );

    this.saveField({ field: field, fractions: fractions });
  }

  addFraction(item: { field: ParameterField }): void {
    let { field } = item;

    let newFraction: Fraction;

    if (isDefined(field.storeModel)) {
      let store = this.modelsQuery
        .getValue()
        .models.find(m => m.modelId === field.storeModel);

      let storeFilter = isDefined(field.storeFilter)
        ? store.storeContent.fields.find(f => f.name === field.storeFilter)
        : undefined;

      let storeResultFirstTypeFraction = isDefined(field.storeFilter)
        ? undefined
        : store.storeContent.results.find(r => r.result === field.storeResult)
            .fraction_types[0];

      let logicGroup: FractionLogic = isUndefined(storeResultFirstTypeFraction)
        ? undefined
        : 'OR';

      let storeFractionSubTypeOptions = isUndefined(
        storeResultFirstTypeFraction
      )
        ? []
        : store.storeContent.results
            .find(r => r.result === field.storeResult)
            .fraction_types.map(ft => {
              let options = [];

              let optionOr: FractionSubTypeOption = {
                logicGroup: 'OR',
                typeValue: ft.type,
                value: `${'OR' satisfies FractionLogic}${TRIPLE_UNDERSCORE}${ft.type}`,
                label: ft.label
              };
              options.push(optionOr);

              let optionAndNot: FractionSubTypeOption = {
                logicGroup: 'AND_NOT',
                value: `${'AND_NOT' satisfies FractionLogic}${TRIPLE_UNDERSCORE}${ft.type}`,
                typeValue: ft.type,
                label: ft.label
              };
              options.push(optionAndNot);

              return options;
            })
            .flat()
            .sort((a, b) => {
              if (a.logicGroup === b.logicGroup) return 0;
              return a.logicGroup === 'OR' ? -1 : 1;
            });

      newFraction = {
        meta: storeResultFirstTypeFraction?.meta,
        operator: isUndefined(logicGroup)
          ? undefined
          : logicGroup === 'OR'
            ? 'Or'
            : 'And',
        logicGroup: logicGroup,
        brick: undefined,
        parentBrick: undefined,
        type: 'StoreFraction',
        storeResult: field.storeResult,
        storeFractionSubTypeOptions: storeFractionSubTypeOptions,
        storeFractionSubType: storeResultFirstTypeFraction?.type,
        storeFractionSubTypeLabel: isDefined(storeResultFirstTypeFraction?.type)
          ? storeFractionSubTypeOptions.find(
              k => k.typeValue === storeResultFirstTypeFraction?.type
            ).label
          : storeResultFirstTypeFraction?.type,
        storeFractionLogicGroupWithSubType:
          isDefined(logicGroup) && isDefined(storeResultFirstTypeFraction?.type)
            ? `${logicGroup}${TRIPLE_UNDERSCORE}${storeResultFirstTypeFraction.type}`
            : undefined,
        controls: isUndefined(storeResultFirstTypeFraction)
          ? storeFilter.fraction_controls.map(control => {
              let newControl: FractionControl = {
                options: control.options,
                value: control.value,
                label: control.label,
                required: control.required,
                name: control.name,
                controlClass: control.controlClass,
                isMetricsDate: control.isMetricsDate
              };
              return newControl;
            })
          : storeResultFirstTypeFraction.controls.map(control => {
              let newControl: FractionControl = {
                options: control.options,
                value: control.value,
                label: control.label,
                required: control.required,
                name: control.name,
                controlClass: control.controlClass,
                isMetricsDate: control.isMetricsDate
              };
              return newControl;
            })
      };
    } else {
      let brick: string =
        isDefined(this.row) && this.row.mconfig.modelType !== 'Malloy'
          ? 'any'
          : MALLOY_FILTER_ANY;

      newFraction = {
        brick: brick,
        parentBrick: brick,
        operator: 'Or',
        type: getFractionTypeForAny({ result: field.result })
      };
    }

    this.saveField({
      field: field,
      fractions: [...field.fractions, newFraction]
    });
  }

  deleteFraction(item: { field: ParameterField; fractionIndex: number }): void {
    let { field, fractionIndex } = item;

    this.saveField({
      field: field,
      fractions: field.fractions.filter((_, index) => index !== fractionIndex)
    });
  }

  private saveField(item: {
    field: ParameterField;
    fractions: Fraction[];
  }): void {
    let { field, fractions } = item;

    if (
      isDefined(field.listen) ||
      (field.required === true && fractions.length === 0)
    ) {
      return;
    }

    let rowChange: RowChange = isDefined(this.row)
      ? {
          rowId: this.row.rowId,
          parameters: this.row.parameters.flatMap(parameter =>
            parameter.apply_to !== field.id
              ? [parameter]
              : fractions.length === 0
                ? []
                : [{ ...parameter, fractions: fractions }]
          )
        }
      : undefined;

    let reportFields: ReportField[] = isDefined(this.row)
      ? this.report.fields
      : this.report.fields.flatMap(reportField =>
          reportField.id !== field.id
            ? [reportField]
            : fractions.length === 0
              ? []
              : [{ ...reportField, fractions: fractions }]
        );

    this.reportService.modifyRows({
      report: this.report,
      changeType: 'EditParameters',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: reportFields,
      chart: undefined
    });
  }

  deleteFilter(item: { field: ParameterField }): void {
    let { field } = item;

    this.saveField({ field: field, fractions: [] });
  }

  getStoreContent(modelId: string) {
    return this.modelsQuery.getValue().models.find(x => x.modelId === modelId)
      ?.storeContent;
  }

  getMetricsEndDateYYYYMMDD(storeId: string) {
    return this.modelsQuery.getValue().models.find(x => x.modelId === storeId)
      ?.dateRangeIncludesRightSide === true
      ? this.report?.metricsEndDateIncludedYYYYMMDD
      : this.report?.metricsEndDateExcludedYYYYMMDD;
  }
}
