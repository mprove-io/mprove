import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';
import { DEFAULT_CHART_SERIES_LINE } from '#common/constants/mconfig-chart';

import { makeCopy } from '#common/functions/make-copy/make-copy';
import type { MconfigChartSeries } from '#common/types/blockml/parts/mconfig/mconfig-chart-series';
import type { RowChange } from '#common/types/blockml/parts/report/row/row-change';
import type { DataRow } from '#common/types/front/report/row/data-row';
import { ReportQuery } from '#front/app/queries/report.query';
import { ReportService } from '#front/app/services/report.service';

@Component({
  standalone: false,
  selector: 'm-chart-renderer',
  templateUrl: './chart-renderer.component.html'
})
export class ChartRendererComponent implements ICellRendererAngularComp {
  params: ICellRendererParams<DataRow>;

  constructor(
    private reportQuery: ReportQuery,
    private reportService: ReportService
  ) {}

  agInit(params: ICellRendererParams<DataRow>) {
    this.params = params;
  }

  refresh(params: ICellRendererParams<DataRow>) {
    this.params = params;
    return true;
  }

  toggleShowChart(item: { event: MouseEvent }): void {
    let { event } = item;

    event.stopPropagation();

    setTimeout(() => {
      let newShowChart = !this.params.data.showChart;

      let report = this.reportQuery.getValue();

      let newChart = makeCopy(report.chart);

      if (newShowChart === true) {
        let newSeries: MconfigChartSeries = makeCopy(DEFAULT_CHART_SERIES_LINE);
        newSeries.dataRowId = this.params.data.rowId;
        newChart.series.push(newSeries);
      }

      let rowChange: RowChange = {
        rowId: this.params.data.rowId,
        formula: this.params.data.formula,
        parameters: this.params.data.parameters,
        metricId: this.params.data.metricId,
        showChart: newShowChart
      };

      this.reportService.modifyRows({
        report: report,
        changeType: 'EditInfo',
        rowChange: rowChange,
        rowIds: undefined,
        reportFields: report.fields,
        chart: newChart
      });
    }, 0);
  }
}
