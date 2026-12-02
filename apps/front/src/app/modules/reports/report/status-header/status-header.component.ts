import { ChangeDetectorRef, Component } from '@angular/core';
import { IHeaderAngularComp } from 'ag-grid-angular';
import { IHeaderParams } from 'ag-grid-community';
import { tap } from 'rxjs';
import { makeId } from '#common/functions/make-id/make-id';
import type { DataRow } from '#common/types/front/report/row/data-row';
import { UiQuery } from '#front/app/queries/ui.query';
import { SpinnerService } from '#front/app/services/spinner.service';

@Component({
  standalone: false,
  selector: 'm-status-header',
  templateUrl: './status-header.component.html',
  host: { class: 'block w-full' }
})
export class StatusHeaderComponent implements IHeaderAngularComp {
  params: IHeaderParams<DataRow>;

  spinnerNameReportStatusHeader: string = makeId();

  isRunning = false;

  showMiniCharts = false;
  showMiniCharts$ = this.uiQuery.showMiniCharts$.pipe(
    tap(x => {
      this.showMiniCharts = x;
    })
  );

  agInit(params: IHeaderParams<DataRow>) {
    this.setIsRunning(params);
    this.updateSpinner();
  }

  refresh(params: IHeaderParams<DataRow>) {
    this.setIsRunning(params);
    this.updateSpinner();
    return true;
  }

  setIsRunning(params: IHeaderParams<DataRow>) {
    this.params = params;
    this.isRunning = this.params.column.getColDef().type === 'running';
  }

  updateSpinner() {
    if (this.isRunning === true) {
      this.spinnerService.localShow({
        name: this.spinnerNameReportStatusHeader
      });
    } else {
      this.spinnerService.localHide({
        name: this.spinnerNameReportStatusHeader
      });
    }
    this.cd.detectChanges();
  }

  constructor(
    private cd: ChangeDetectorRef,
    private uiQuery: UiQuery,
    private spinnerService: SpinnerService
  ) {}

  toggleShowMiniCharts() {
    let newShowMiniChartsValue = !this.showMiniCharts;
    this.showMiniCharts = newShowMiniChartsValue;

    this.uiQuery.updatePart({ showMiniCharts: newShowMiniChartsValue });
  }
}
