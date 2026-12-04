import { Component, Input, type OnChanges } from '@angular/core';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ModelX } from '#common/types/backend/parts/model/model-x';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';
import type { Parameter } from '#common/types/blockml/parts/report/row/parameter';
import type { RowChange } from '#common/types/blockml/parts/report/row/row-change';
import type { DataRow } from '#common/types/front/report/row/data-row';
import { makeModelParameterFields } from '#front/app/functions/make-model-parameter-fields';
import { makeTopParameterFields } from '#front/app/functions/make-top-parameter-fields';
import { ModelsQuery } from '#front/app/queries/models.query';
import { ReportService } from '#front/app/services/report.service';
import type { ParameterField } from '../../shared/parameter-filters/parameter-field';
import type { ParameterFractionsChange } from '../../shared/parameter-filters/parameter-fractions-change';
import type { ParameterListenerChange } from '../../shared/parameter-filters/parameter-listener-change';

@Component({
  standalone: false,
  selector: 'm-report-filters',
  templateUrl: './report-filters.component.html'
})
export class ReportFiltersComponent implements OnChanges {
  @Input({ required: true }) report: ReportX;
  @Input() row?: DataRow;

  fields: ParameterField[] = [];

  constructor(
    private modelsQuery: ModelsQuery,
    private reportService: ReportService
  ) {}

  ngOnChanges(): void {
    let models: ModelX[] = this.modelsQuery.getValue().models;

    if (isUndefined(this.row)) {
      this.fields = makeTopParameterFields({
        fields: this.report.fields,
        storeModels: models,
        metricsEndDateIncludedYYYYMMDD:
          this.report.metricsEndDateIncludedYYYYMMDD,
        metricsEndDateExcludedYYYYMMDD:
          this.report.metricsEndDateExcludedYYYYMMDD
      });

      return;
    }

    let model: ModelX = models.find(
      candidate => candidate.modelId === this.row.mconfig?.modelId
    );

    let listen: Record<string, string> = Object.fromEntries(
      this.row.parameters.map(parameter => [
        parameter.apply_to,
        parameter.listen
      ])
    );

    let fields: ParameterField[] = makeModelParameterFields({
      mconfig: this.row.mconfig,
      storeContent: model?.storeContent,
      listenerFields: this.report.fields,
      listen: listen,
      metricsEndDateYYYYMMDD:
        model?.dateRangeIncludesRightSide === true
          ? this.report.metricsEndDateIncludedYYYYMMDD
          : this.report.metricsEndDateExcludedYYYYMMDD
    });

    this.fields = fields.filter(field =>
      this.row.parameters.some(parameter => parameter.apply_to === field.id)
    );
  }

  changeFractions(item: ParameterFractionsChange): void {
    let { fieldId, fractions } = item;

    if (isDefined(this.row)) {
      this.saveRowParameters({
        parameters: this.row.parameters.flatMap(parameter =>
          parameter.apply_to !== fieldId
            ? [parameter]
            : fractions.length === 0
              ? []
              : [{ ...parameter, fractions: fractions }]
        )
      });

      return;
    }

    let reportFields: ReportField[] = this.report.fields.flatMap(reportField =>
      reportField.id !== fieldId
        ? [reportField]
        : fractions.length === 0
          ? []
          : [{ ...reportField, fractions: fractions }]
    );

    this.save({ reportFields: reportFields });
  }

  changeListener(item: ParameterListenerChange): void {
    let { fieldId, listenerId } = item;

    let reportField: ReportField = this.report.fields.find(
      candidate => candidate.id === listenerId
    );

    this.saveRowParameters({
      parameters: this.row.parameters.map(parameter =>
        parameter.apply_to === fieldId
          ? {
              ...parameter,
              listen: reportField?.id,
              fractions: reportField?.fractions ?? parameter.fractions
            }
          : parameter
      )
    });
  }

  private saveRowParameters(item: { parameters: Parameter[] }): void {
    let { parameters } = item;

    this.save({
      rowChange: { rowId: this.row.rowId, parameters: parameters },
      reportFields: this.report.fields
    });
  }

  private save(item: {
    rowChange?: RowChange;
    reportFields: ReportField[];
  }): void {
    let { rowChange, reportFields } = item;

    this.reportService.modifyRows({
      report: this.report,
      changeType: 'EditParameters',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: reportFields,
      chart: undefined
    });
  }
}
