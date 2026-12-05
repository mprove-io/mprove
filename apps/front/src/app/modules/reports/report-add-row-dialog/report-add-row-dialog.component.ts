import { ChangeDetectorRef, Component, HostListener } from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { combineLatest } from 'rxjs';
import { tap } from 'rxjs/operators';

import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ModelMetricX } from '#common/types/backend/parts/model/model-metric-x';
import type { RowChange } from '#common/types/blockml/parts/report/row/row-change';
import type { RowType } from '#common/types/blockml/parts/report/row/row-type';
import { MemberQuery } from '#front/app/queries/member.query';
import { ModelsQuery } from '#front/app/queries/models.query';
import { ReportQuery } from '#front/app/queries/report.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { ApiService } from '#front/app/services/api.service';
import { ReportService } from '#front/app/services/report.service';
import type { SearchablePickerOption } from '../../shared/searchable-picker/searchable-picker.component';

export type ReportAddRowDialogData = {
  apiService: ApiService;
};

@Component({
  standalone: false,
  selector: 'm-report-add-row-dialog',
  templateUrl: './report-add-row-dialog.component.html'
})
export class ReportAddRowDialogComponent {
  readonly namedRowTypes: RowType[] = ['header', 'formula'];

  @HostListener('window:keydown.esc')
  onEscape() {
    this.ref.close();
  }

  rowType: RowType = 'metric';

  newNameForm: FormGroup<{
    name: FormControl<string>;
  }> = this.fb.group({
    name: this.fb.control<string>(undefined, [Validators.required])
  });

  newFormulaForm: FormGroup<{
    formula: FormControl<string>;
  }> = this.fb.group({
    formula: this.fb.control<string>(undefined, [Validators.required])
  });

  metricOptions: SearchablePickerOption[] = [];

  metricById = new Map<string, ModelMetricX>();

  metricsHasAccess$ = combineLatest([this.structQuery.metrics$]).pipe(
    tap(([metrics]: [ModelMetricX[]]) => {
      let accessibleMetrics: ModelMetricX[] = metrics.filter(
        metric => metric.hasAccessToModel === true
      );

      this.metricById = new Map(
        accessibleMetrics.map(metric => [metric.metricId, metric])
      );
      this.metricOptions = accessibleMetrics.map(metric => ({
        value: metric.metricId,
        label: `${metric.topLabel} ${metric.partNodeLabel} ${metric.partFieldLabel} by ${metric.timeNodeLabel} ${metric.timeFieldLabel} ${metric.connectionType}`
      }));

      this.cd.detectChanges();
    })
  );

  newMetricId: string;

  constructor(
    public ref: DialogRef<ReportAddRowDialogData>,
    private fb: FormBuilder,
    private reportService: ReportService,
    private structQuery: StructQuery,
    private memberQuery: MemberQuery,
    private modelsQuery: ModelsQuery,
    private reportQuery: ReportQuery,
    private cd: ChangeDetectorRef
  ) {}

  emptyOnClick() {
    this.rowType = 'empty';
  }

  metricOnClick() {
    this.rowType = 'metric';
  }

  formulaOnClick() {
    this.rowType = 'formula';

    this.newNameForm.controls['name'].setValue(undefined);
    this.newNameForm.controls['name'].markAsUntouched();

    this.newFormulaForm.controls['formula'].setValue(undefined);
    this.newFormulaForm.controls['formula'].markAsUntouched();
  }

  headerOnClick() {
    this.rowType = 'header';

    this.newNameForm.controls['name'].setValue(undefined);
    this.newNameForm.controls['name'].markAsUntouched();
  }

  save() {
    if (this.rowType === 'header') {
      this.newNameForm.controls['name'].markAsTouched();

      if (this.newNameForm.valid === false) {
        return;
      }
    } else if (this.rowType === 'formula') {
      this.newNameForm.controls['name'].markAsTouched();
      this.newFormulaForm.controls['formula'].markAsTouched();

      if (
        this.newNameForm.valid === false ||
        this.newFormulaForm.valid === false
      ) {
        return;
      }
    } else if (this.rowType === 'metric') {
      if (isUndefined(this.newMetricId)) {
        return;
      }
    }

    let report = this.reportQuery.getValue();

    let rowChange: RowChange =
      this.rowType === 'metric'
        ? {
            metricId: this.newMetricId,
            rowType: 'metric',
            showChart: false
          }
        : this.rowType === 'formula'
          ? {
              name: this.newNameForm.controls['name'].value,
              formula: this.newFormulaForm.controls['formula'].value,
              showChart: false
            }
          : this.rowType === 'header'
            ? {
                name: this.newNameForm.controls['name'].value,
                showChart: false
              }
            : this.rowType === 'empty'
              ? {
                  rowType: 'empty',
                  showChart: false
                }
              : undefined;

    this.reportService.modifyRows({
      report: report,
      changeType:
        this.rowType === 'metric'
          ? 'AddMetric'
          : this.rowType === 'formula'
            ? 'AddFormula'
            : this.rowType === 'header'
              ? 'AddHeader'
              : this.rowType === 'empty'
                ? 'AddEmpty'
                : undefined,
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: report.fields,
      chart: undefined
    });

    this.ref.close();
  }

  cancel() {
    this.ref.close();
  }
}
