import { ChangeDetectorRef, Component } from '@angular/core';
import { DialogService } from '@ngneat/dialog';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';
import { tap } from 'rxjs';
import type { ModelMetricX } from '#common/types/backend/parts/model/model-metric-x';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { RowType } from '#common/types/blockml/parts/report/row/row-type';
import type { DataRow } from '#common/types/front/report/row/data-row';
import { getSelectValid } from '#front/app/functions/get-select-valid';
import { ReportQuery } from '#front/app/queries/report.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ApiService } from '#front/app/services/api.service';
import { DataService } from '#front/app/services/data.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { RowComponent, type RowDialogData } from '../../row/row.component';

@Component({
  standalone: false,
  selector: 'm-metric-renderer',
  templateUrl: './metric-renderer.component.html'
})
export class MetricRendererComponent implements ICellRendererAngularComp {
  params: ICellRendererParams<DataRow>;

  metric: ModelMetricX;

  report: ReportX;

  showMetricsModelName = false;
  showMetricsTimeFieldName = false;

  uiQuery$ = this.uiQuery.select().pipe(
    tap(x => {
      this.showMetricsModelName = x.showMetricsModelName;
      this.showMetricsTimeFieldName = x.showMetricsTimeFieldName;

      this.cd.detectChanges();
    })
  );

  constructor(
    private cd: ChangeDetectorRef,
    private dialogService: DialogService,
    private structQuery: StructQuery,
    private uiQuery: UiQuery,
    private reportQuery: ReportQuery,
    private dataService: DataService,
    private apiService: ApiService,
    private myDialogService: MyDialogService
  ) {}

  agInit(params: ICellRendererParams<DataRow>) {
    this.params = params;

    this.update(params);
  }

  refresh(params: ICellRendererParams<DataRow>) {
    this.update(params);

    return true;
  }

  update(params: ICellRendererParams<DataRow>) {
    this.params = params;

    if (this.params.data.rowType === 'metric') {
      let struct = this.structQuery.getValue();

      this.report = this.reportQuery.getValue();

      this.metric = struct.metrics.find(
        y => y.metricId === this.params.data.metricId
      );
    }
  }

  addParameter(): void {
    this.myDialogService.showRowAddFilter({
      apiService: this.apiService,
      reportSelectedNode: this.params.node
    });
  }

  openRowDetails(item: { event: MouseEvent }): void {
    let { event } = item;

    event.stopPropagation();

    let data: RowDialogData = {
      reportId: this.reportQuery.getValue().reportId,
      rowId: this.params.data.rowId
    };

    this.dialogService.open(RowComponent, {
      data: data,
      width: 'min(1100px, 95vw)',
      maxHeight: '90vh',
      closeButton: true
    });
  }

  showDialog(event?: MouseEvent) {
    if (
      (['header', 'empty'] satisfies RowType[]).findIndex(
        candidate => candidate === this.params.data.rowType
      ) < 0
    ) {
      event.stopPropagation();
    }

    if (this.params.data.rowType === 'metric') {
      let qData =
        this.params.data.mconfig.queryId === this.params.data.query.queryId
          ? this.dataService.makeQData({
              query: this.params.data.query,
              mconfig: this.params.data.mconfig
            })
          : [];

      let selectValidResult = getSelectValid({
        chart: this.params.data.mconfig.chart,
        mconfigFields: this.params.data.mconfig.fields,
        isStoreModel: this.params.data.mconfig.modelType === 'Store'
      });

      this.myDialogService.showChart({
        apiService: this.apiService,
        mconfig: this.params.data.mconfig,
        query: this.params.data.query,
        qData: qData,
        canAccessModel: this.params.data.hasAccessToModel,
        showNav: this.params.data.rowType === 'metric',
        isSelectValid: selectValidResult.isSelectValid,
        metricId: this.params.data.metricId,
        isToDuplicateQuery: true,
        setPivotDefaults: true
      });
    } else if (this.params.data.rowType === 'formula') {
      let chartPointsData = this.uiQuery.getValue().chartPointsData;

      this.myDialogService.showChartFormula({
        row: this.params.data,
        chartPointsData: chartPointsData
      });
    }
  }
}
