import { CommonModule } from '@angular/common';
import { Component, HostListener, type OnInit } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { EMPTY_CHART_ID } from '#common/constants/top';
import type { Model } from '#common/types/blockml/parts/model/model';
import { NavigateService } from '#front/app/services/navigate.service';

export type DashboardAddTileDialogData = {
  models: Model[];
};

@Component({
  selector: 'm-dashboard-add-tile-dialog',
  templateUrl: './dashboard-add-tile-dialog.component.html',
  standalone: true,
  imports: [CommonModule]
})
export class DashboardAddTileDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  readonly models: Model[] = this.ref.data.models;

  constructor(
    public ref: DialogRef<DashboardAddTileDialogData>,
    private navigateService: NavigateService
  ) {}

  ngOnInit(): void {
    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  navToModel(modelId: string) {
    this.ref.close();

    this.navigateService.navigateToChart({
      modelId: modelId,
      chartId: EMPTY_CHART_ID
    });
  }
}
