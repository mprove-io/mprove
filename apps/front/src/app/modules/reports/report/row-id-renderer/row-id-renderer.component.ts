import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import type { ICellRendererParams } from 'ag-grid-community';
import type { DataRow } from '#common/types/front/report/row/data-row';

@Component({
  standalone: false,
  selector: 'm-row-id-renderer',
  templateUrl: './row-id-renderer.component.html'
})
export class RowIdRendererComponent implements ICellRendererAngularComp {
  params: ICellRendererParams<DataRow>;

  agInit(params: ICellRendererParams<DataRow>) {
    this.params = params;

    params.registerRowDragger(params.eGridCell, undefined, undefined, true);
  }

  refresh(params: ICellRendererParams<DataRow>) {
    this.params = params;
    return true;
  }
}
