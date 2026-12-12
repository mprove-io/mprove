import { Component, input } from '@angular/core';
import { TippyDirective } from '@ngneat/helipopper';
import { StandardTableComponent } from '../../../../shared/standard-table/standard-table.component';

@Component({
  selector: 'm-sample-table',
  imports: [StandardTableComponent, TippyDirective],
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <m-standard-table [isEmpty]="!columnNames()?.length" emptyMessage="No data">
      <ng-template>
        <thead>
          <tr>
            @for (col of columnNames(); track $index) {
              <th
                class="max-w-[250px] select-none truncate text-left"
                tp
                tpUseTextContent
                tpOnlyTextOverflow
                tpClassName="[overflow-wrap:anywhere]"
              >
                {{ col }}
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track $index) {
            <tr>
              @for (cell of row; track $index) {
                <td
                  class="min-w-[120px] max-w-[250px] truncate"
                  tp
                  tpUseTextContent
                  tpOnlyTextOverflow
                  tpClassName="[overflow-wrap:anywhere]"
                >
                  {{ cell }}
                </td>
              }
            </tr>
          }
        </tbody>
      </ng-template>
    </m-standard-table>
  `
})
export class SampleTableComponent {
  readonly columnNames = input.required<string[]>();

  readonly rows = input.required<string[][]>();
}
