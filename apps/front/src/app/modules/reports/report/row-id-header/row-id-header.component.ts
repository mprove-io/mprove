import { Component, inject, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TippyDirective } from '@ngneat/helipopper';
import type { IHeaderAngularComp } from 'ag-grid-angular';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { MemberQuery } from '#front/app/queries/member.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';

@Component({
  selector: 'm-row-id-header',
  standalone: true,
  imports: [SharedModule, TippyDirective],
  host: { class: 'w-full' },
  template: `
    <div
      class="custom-header flex items-center justify-center"
      [tp]="isExplorer() ? 'Add row' : 'Explorer role required'"
    >
      <button
        type="button"
        data-cy="metricsAddRowButton"
        class="standard-table-icon-action text-s1 disabled:text-s400 cursor-pointer disabled:cursor-default"
        aria-label="Add row"
        (click)="addRow()"
        [disabled]="!isExplorer()"
      >
        <m-add-icon aria-hidden="true"></m-add-icon>
      </button>
    </div>
  `
})
export class RowIdHeaderComponent implements IHeaderAngularComp {
  private readonly apiService: ApiService = inject(ApiService);

  private readonly myDialogService: MyDialogService = inject(MyDialogService);

  readonly isExplorer: Signal<boolean> = toSignal(
    inject(MemberQuery).isExplorer$,
    { initialValue: false }
  );

  agInit(): void {
    // The button depends only on the current member, not the column data.
  }

  refresh(): boolean {
    return true;
  }

  addRow(): void {
    this.myDialogService.showReportAddRow({
      apiService: this.apiService
    });
  }
}
