import { Component, type OnInit } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { makeId } from '#common/functions/make-id/make-id';
import type { DashboardX } from '#common/types/backend/parts/dashboard/dashboard-x';
import type { Model } from '#common/types/blockml/parts/model/model';
import type { DashboardX2 } from '#common/types/front/dashboard/dashboard-x-2';
import { prepareListenerRow } from '#front/app/modules/shared/listeners-table/prepare-listener-row';
import { UiQuery } from '#front/app/queries/ui.query';
import type { DashboardService } from '#front/app/services/dashboard.service';

export type DashboardEditListenersDialogData = {
  dashboardService: DashboardService;
  models: Model[];
  dashboard: DashboardX;
};

@Component({
  standalone: false,
  selector: 'm-dashboard-edit-listeners-dialog',
  templateUrl: './dashboard-edit-listeners-dialog.component.html'
})
export class DashboardEditListenersDialogComponent implements OnInit {
  dashboard: DashboardX2;

  constructor(
    public ref: DialogRef<DashboardEditListenersDialogData>,
    private uiQuery: UiQuery
  ) {}

  ngOnInit() {
    this.dashboard = makeCopy(this.ref.data.dashboard);

    this.dashboard.tiles.forEach(tile => {
      let model: Model = this.ref.data.models.find(
        m => m.modelId === tile.modelId
      );

      let swap: Record<string, string[]> = {};

      Object.keys(tile.listen).forEach(modelFieldId => {
        let dashboardFieldId: string = tile.listen[modelFieldId];

        if (isUndefined(swap[dashboardFieldId])) {
          swap[dashboardFieldId] = [modelFieldId];
        } else {
          swap[dashboardFieldId].push(modelFieldId);
        }
      });

      prepareListenerRow({
        row: tile,
        model: model,
        fields: this.dashboard.fields,
        swap: swap
      });
    });

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  apply() {
    this.ref.close();

    this.dashboard.tiles.forEach(x => {
      let newListen: { [a: string]: string } = {};

      Object.keys(x.mconfigListenSwap).forEach(dashboardFieldId => {
        x.mconfigListenSwap[dashboardFieldId]
          .filter(y => isDefined(y))
          .forEach(modelFieldId => {
            newListen[modelFieldId] = dashboardFieldId;
          });
      });

      x.listen = newListen;

      delete x.mconfigListenSwap;
      delete x.modelFields;
    });

    let dashboardService: DashboardService = this.ref.data.dashboardService;

    dashboardService.editDashboard({
      isDraft: this.dashboard.draft,
      tiles: this.dashboard.tiles,
      oldDashboardId: this.dashboard.dashboardId,
      newDashboardId: makeId(),
      newDashboardFields: this.dashboard.fields,
      timezone: this.uiQuery.getValue().timezone,
      isQueryCache: false,
      cachedQueryMconfigIds: []
    });
  }

  cancel() {
    this.ref.close();
  }
}
