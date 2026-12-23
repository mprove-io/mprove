import { Component, type OnInit } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { Model } from '#common/types/blockml/parts/model/model';
import type { Listener } from '#common/types/blockml/parts/report/row/listener';
import type { Row } from '#common/types/blockml/parts/report/row/row';
import type { ReportX2 } from '#common/types/front/report/report-x-2';
import type { RowX2 } from '#common/types/front/report/row/row-x-2';
import { prepareListenerRow } from '#front/app/modules/shared/listeners-table/prepare-listener-row';
import type { ReportService } from '#front/app/services/report.service';

export type ReportEditListenersDialogData = {
  reportService: ReportService;
  models: Model[];
  report: ReportX;
};

@Component({
  standalone: false,
  selector: 'm-report-edit-listeners-dialog',
  templateUrl: './report-edit-listeners-dialog.component.html'
})
export class ReportEditListenersDialogComponent implements OnInit {
  readonly metricRowType: Row['rowType'] = 'metric';

  report: ReportX2;
  reportRows: RowX2[] = [];

  constructor(public ref: DialogRef<ReportEditListenersDialogData>) {}

  ngOnInit() {
    this.report = makeCopy(this.ref.data.report);

    this.reportRows = this.report.rows.filter((row: Row) =>
      isDefined(row.mconfig)
    );

    this.reportRows.forEach(row => {
      let model: Model = this.ref.data.models.find(
        m => m.modelId === row.mconfig?.modelId
      );

      let swap: Record<string, string[]> = {};

      row.parameters
        .filter(p => isDefined(p.listen))
        .forEach(p => {
          let reportFieldId: string = p.listen;

          if (isUndefined(swap[reportFieldId])) {
            swap[reportFieldId] = [p.apply_to];
          } else {
            swap[reportFieldId].push(p.apply_to);
          }
        });

      prepareListenerRow({
        row: row,
        model: model,
        fields: this.report.fields,
        swap: swap
      });
    });

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  apply() {
    this.ref.close();

    let listeners: Listener[] = [];

    this.reportRows.forEach(x => {
      Object.keys(x.mconfigListenSwap).forEach(reportFieldId => {
        x.mconfigListenSwap[reportFieldId]
          .filter(y => isDefined(y))
          .forEach(modelFieldId => {
            let listener: Listener = {
              rowId: x.rowId,
              applyTo: modelFieldId,
              listen: reportFieldId
            };

            listeners.push(listener);
          });
      });

      delete x.mconfigListenSwap;
      delete x.modelFields;
    });

    let reportService: ReportService = this.ref.data.reportService;

    reportService.modifyRows({
      report: this.report,
      changeType: 'EditListeners',
      rowChange: undefined,
      rowIds: undefined,
      reportFields: this.report.fields,
      listeners: listeners,
      chart: undefined
    });
  }

  cancel() {
    this.ref.close();
  }
}
