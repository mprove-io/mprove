import { ChangeDetectorRef, Component } from '@angular/core';
import { IHeaderAngularComp } from 'ag-grid-angular';
import { IHeaderParams } from 'ag-grid-community';
import { tap } from 'rxjs';
import type { DataRow } from '#common/types/front/report/row/data-row';
import { UiQuery } from '#front/app/queries/ui.query';

@Component({
  standalone: false,
  selector: 'm-status-header',
  templateUrl: './status-header.component.html',
  host: { class: 'block w-full' }
})
export class StatusHeaderComponent implements IHeaderAngularComp {
  params: IHeaderParams<DataRow>;

  isRunning = false;

  showMiniCharts = false;
  showMiniCharts$ = this.uiQuery.showMiniCharts$.pipe(
    tap(x => {
      this.showMiniCharts = x;
    })
  );

  agInit(params: IHeaderParams<DataRow>) {
    this.setIsRunning(params);
    this.cd.detectChanges();
  }

  refresh(params: IHeaderParams<DataRow>) {
    this.setIsRunning(params);
    this.cd.detectChanges();
    return true;
  }

  setIsRunning(params: IHeaderParams<DataRow>) {
    this.params = params;
    this.isRunning = this.params.column.getColDef().type === 'running';
  }

  constructor(
    private cd: ChangeDetectorRef,
    private uiQuery: UiQuery
  ) {}

  toggleShowMiniCharts() {
    let newShowMiniChartsValue = !this.showMiniCharts;
    this.showMiniCharts = newShowMiniChartsValue;

    this.uiQuery.updatePart({ showMiniCharts: newShowMiniChartsValue });
  }
}
