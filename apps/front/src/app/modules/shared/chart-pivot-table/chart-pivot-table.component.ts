import {
  Component,
  EventEmitter,
  Input,
  type OnChanges,
  type OnDestroy,
  Output,
  signal,
  type WritableSignal
} from '@angular/core';
import {
  BaseGridPlugin,
  type ColumnConfig,
  type ColumnResizeDetail,
  type HeaderClickEvent
} from '@toolbox-web/grid';
import type { GridConfig } from '@toolbox-web/grid-angular';
import {
  DEFAULT_PIVOT_COLUMNS_WIDTH,
  DEFAULT_PIVOT_FIRST_COLUMN_WIDTH
} from '#common/constants/mconfig-chart';
import type { MconfigField } from '#common/types/backend/parts/mconfig/mconfig-field';
import type { FileParameter } from '#common/types/blockml/parts/file/file-parameter';
import type { MconfigChart } from '#common/types/blockml/parts/mconfig/mconfig-chart';
import type { PivotSortDirection } from '#front/app/modules/shared/chart-pivot-table/pivot-sort-direction';
import { StructQuery } from '#front/app/queries/struct.query';
import { DataService, type QDataRow } from '#front/app/services/data.service';

type PivotTableRow = {
  [key: string]: string | number | null;
};

type PivotHeaderPart = {
  label: string;
  isName: boolean;
};

type PivotHeaderItem = {
  text: string;
  parts: PivotHeaderPart[];
};

type PivotFieldHeader = {
  label: string;
  prefix: string[];
};

type PivotValueFormatMetadata = {
  currencyPrefix: string | undefined;
  currencySuffix: string | undefined;
  formatNumber: string | undefined;
  thousandsSeparator: string;
};

class PivotGeneratedHeaderPlugin extends BaseGridPlugin<{
  hasColumnDimensions: boolean;
  valueColumnsWidth: number;
  firstColumnWidth: number;
  measureHeaders: Record<string, PivotFieldHeader>;
  measureLabels: Record<string, string>;
  pivotColumnOrder: Record<string, number>;
  pivotValueFields: string[];
  rowHeaders: PivotFieldHeader[];
}> {
  static override readonly manifest = {
    hookPriority: { processColumns: 100 }
  };

  readonly name = 'myPivotGeneratedHeader';

  override afterRender(): void {
    let header: HTMLElement = this.gridElement.querySelector('.header');

    if (header) {
      this.gridElement.style.setProperty(
        '--pivot-header-height',
        `${header.offsetHeight}px`
      );
    }
  }

  override processColumns(columns: readonly ColumnConfig[]): ColumnConfig[] {
    let processedColumns = columns.map(column => {
      if (column.field === '__pivotLabel') {
        return {
          ...column,
          __originalWidth: this.config.firstColumnWidth,
          header: this.makeRowGroupHeaderText(),
          headerLabelRenderer: () => this.makeRowGroupHeaderLabel(),
          width: this.config.firstColumnWidth
        };
      }

      let header = this.makePivotColumnHeader({
        column: column
      });

      if (!header) {
        return column;
      }

      return {
        ...column,
        __originalWidth: this.config.valueColumnsWidth,
        header: header.text,
        headerLabelRenderer: () =>
          this.makePivotColumnHeaderLabel({
            header: header
          }),
        width: this.config.valueColumnsWidth
      };
    });

    return this.sortPivotValueColumns({ columns: processedColumns });
  }

  private sortPivotValueColumns(item: { columns: ColumnConfig[] }) {
    let { columns } = item;

    if (!this.config.hasColumnDimensions) {
      return columns;
    }

    return [...columns].sort((a, b) => {
      let aOrder = this.getPivotValueColumnOrder({ column: a });
      let bOrder = this.getPivotValueColumnOrder({ column: b });

      if (aOrder === bOrder) {
        return (
          this.getPivotValueFieldOrder({ column: a }) -
          this.getPivotValueFieldOrder({ column: b })
        );
      }

      return aOrder - bOrder;
    });
  }

  private getPivotValueFieldOrder(item: { column: ColumnConfig }) {
    let { column } = item;
    let fieldParts = column.field.split('|');
    let valueField = fieldParts[fieldParts.length - 1];
    let order = this.config.pivotValueFields.indexOf(valueField);

    return order === -1 ? 0 : order;
  }

  private getPivotValueColumnOrder(item: { column: ColumnConfig }) {
    let { column } = item;

    if (column.field === '__pivotLabel') {
      return Number.NEGATIVE_INFINITY;
    }

    if (column.field === '__pivotTotal') {
      return Number.POSITIVE_INFINITY;
    }

    let fieldParts = column.field.split('|');
    let valueField = fieldParts[fieldParts.length - 1];
    let isPivotValueColumn =
      this.config.pivotValueFields.indexOf(valueField) > -1;

    if (!isPivotValueColumn || fieldParts.length < 2) {
      return Number.POSITIVE_INFINITY - 1;
    }

    let columnKey = fieldParts.slice(0, -1).join('|');

    return (
      this.config.pivotColumnOrder[columnKey] ?? Number.POSITIVE_INFINITY - 1
    );
  }

  private makePivotColumnHeader(item: { column: ColumnConfig }) {
    let { column } = item;
    let fieldParts = column.field.split('|');
    let valueField = fieldParts[fieldParts.length - 1];
    let isPivotValueColumn =
      this.config.pivotValueFields.indexOf(valueField) > -1;
    let measureLabel = this.config.measureLabels[valueField] || valueField;

    if (!isPivotValueColumn) {
      return undefined;
    }

    if (!this.config.hasColumnDimensions) {
      let measureHeader = this.config.measureHeaders[valueField];
      let measurePrefix = measureHeader?.prefix || [];
      let text =
        measurePrefix.length > 0
          ? `${measurePrefix.join(' ')}\n${measureLabel}`
          : measureLabel;

      return {
        dimensionLabels: [] as string[],
        measureLabel: measureLabel,
        measurePrefix: measurePrefix,
        text: text
      };
    }

    if (fieldParts.length < 2) {
      return undefined;
    }

    let dimensionLabels = fieldParts.slice(0, -1);
    let text = [measureLabel, ...dimensionLabels].join('\n');

    return {
      dimensionLabels: dimensionLabels,
      measureLabel: measureLabel,
      measurePrefix: [],
      text: text
    };
  }

  private makePivotColumnHeaderLabel(item: {
    header: {
      dimensionLabels: string[];
      measureLabel: string;
      measurePrefix: string[];
      text: string;
    };
  }) {
    let { header } = item;

    let container = document.createElement('span');
    container.className = 'm-pivot-generated-header';

    if (header.measurePrefix.length > 0) {
      let prefix = document.createElement('span');
      prefix.className = 'm-pivot-column-header-prefix';
      prefix.textContent = header.measurePrefix.join(' ');
      container.appendChild(prefix);
    }

    let measure = document.createElement('span');
    measure.className = 'm-pivot-column-header-measure';
    measure.textContent = header.measureLabel;
    container.appendChild(measure);

    header.dimensionLabels.forEach(dimensionLabel => {
      let dimension = document.createElement('span');
      dimension.className = 'm-pivot-column-header-dimension';
      dimension.textContent = dimensionLabel;
      container.appendChild(dimension);
    });

    this.prepareHeaderLines({ container: container });

    return container;
  }

  private prepareHeaderLines(item: { container: HTMLElement }): void {
    let { container } = item;

    // Keep text and punctuation in reading order inside the RTL ellipsis box.
    Array.from(container.children).forEach(line => {
      let content: HTMLElement = document.createElement('bdi');

      content.append(...Array.from(line.childNodes));

      line.appendChild(content);
    });
  }

  private makeRowGroupHeaderText() {
    return this.config.rowHeaders
      .map(rowHeader => {
        if (this.config.rowHeaders.length === 1) {
          return rowHeader.prefix.length > 0
            ? `${rowHeader.prefix.join(' ')}\n${rowHeader.label}`
            : rowHeader.label;
        }

        return rowHeader.prefix.length > 0
          ? `${rowHeader.prefix.join(' ')} ${rowHeader.label}`
          : rowHeader.label;
      })
      .join('\n');
  }

  private makeRowGroupHeaderLabel() {
    let container = document.createElement('span');
    container.className = 'm-pivot-row-group-header';

    this.config.rowHeaders.forEach(rowHeader => {
      if (this.config.rowHeaders.length === 1) {
        if (rowHeader.prefix.length > 0) {
          let prefixRow = document.createElement('span');
          prefixRow.className = 'm-pivot-row-group-header-line';

          let prefix = document.createElement('span');
          prefix.className = 'm-pivot-column-header-prefix';
          prefix.textContent = rowHeader.prefix.join(' ');
          prefixRow.appendChild(prefix);

          container.appendChild(prefixRow);
        }

        let labelRow = document.createElement('span');
        labelRow.className = 'm-pivot-row-group-header-line';

        let label = document.createElement('span');
        label.className = 'm-pivot-column-header-measure';
        label.textContent = rowHeader.label;
        labelRow.appendChild(label);

        container.appendChild(labelRow);
        return;
      }

      let row = document.createElement('span');
      row.className = 'm-pivot-row-group-header-line';

      rowHeader.prefix.forEach(rowHeaderPrefix => {
        let prefix = document.createElement('span');
        prefix.className = 'm-pivot-column-header-prefix';
        prefix.style.fontWeight = '400';
        prefix.textContent = `${rowHeaderPrefix} `;
        row.appendChild(prefix);
      });

      let label = document.createElement('span');
      label.className = 'm-pivot-column-header-measure';
      label.textContent = rowHeader.label;
      row.appendChild(label);

      container.appendChild(row);
    });

    this.prepareHeaderLines({ container: container });

    return container;
  }
}

class PivotAlwaysExpandedPlugin extends BaseGridPlugin<{ enabled: boolean }> {
  readonly name = 'mprovePivotAlwaysExpanded';

  override afterRender() {
    if (!this.config.enabled) {
      return;
    }

    if (
      this.rows.findIndex(
        row => row.__pivotHasChildren && row.__pivotExpanded === false
      ) < 0
    ) {
      return;
    }

    let pivotPlugin = this.grid.getPluginByName?.('pivot') as
      | { expandAll: () => void }
      | undefined;

    pivotPlugin?.expandAll();
  }
}

class PivotDescFirstSortPlugin extends BaseGridPlugin {
  static override readonly manifest = {
    hookPriority: { onHeaderClick: -20 }
  };

  readonly name = 'mprovePivotDescFirstSort';

  override onHeaderClick(event: HeaderClickEvent) {
    let field = event.field;
    let isPivotField = this.isPivotField({ field: field });

    if (!isPivotField) {
      return false;
    }

    let sortModel = this.getSortModel();
    let existingSort = sortModel.find(sort => sort.field === field);
    let nextSortModel: Array<{ field: string; direction: PivotSortDirection }>;

    if (!existingSort) {
      nextSortModel = [{ field: field, direction: 'desc' }];
    } else if (existingSort.direction === 'desc') {
      nextSortModel = [{ field: field, direction: 'asc' }];
    } else {
      nextSortModel = [];
    }

    this.grid?.query?.('sort:set-model', nextSortModel);

    return true;
  }

  private getSortModel() {
    let results = this.grid?.query?.('sort:get-model', null);
    let firstResult = Array.isArray(results) ? results[0] : [];

    return Array.isArray(firstResult)
      ? (firstResult as Array<{ field: string; direction: PivotSortDirection }>)
      : [];
  }

  private isPivotField(item: { field: string }) {
    let { field } = item;

    return (
      field === '__pivotLabel' ||
      field === '__pivotTotal' ||
      field.includes('|')
    );
  }
}

class PivotEmptyLastSortPlugin extends BaseGridPlugin {
  static override readonly manifest = {
    hookPriority: { processRows: 200 }
  };

  readonly name = 'mprovePivotEmptyLastSort';

  override processRows(rows: readonly PivotTableRow[]): PivotTableRow[] {
    let sortModel = this.getSortModel();
    let activeSort = sortModel[0];

    if (!activeSort || !this.isPivotField({ field: activeSort.field })) {
      return [...rows];
    }

    return this.sortRowsAtDepth({
      rows: [...rows],
      depth: 0,
      field: activeSort.field,
      direction: activeSort.direction
    });
  }

  private sortRowsAtDepth(item: {
    rows: PivotTableRow[];
    depth: number;
    field: string;
    direction: PivotSortDirection;
  }) {
    let { rows, depth, field, direction } = item;
    let blocks: PivotTableRow[][] = [];
    let index = 0;

    while (index < rows.length) {
      let row = rows[index];
      let rowDepth = this.getRowDepth({ row: row });

      if (rowDepth !== depth) {
        blocks.push([row]);
        index += 1;
        continue;
      }

      let blockEnd = index + 1;

      while (
        blockEnd < rows.length &&
        this.getRowDepth({ row: rows[blockEnd] }) > depth
      ) {
        blockEnd += 1;
      }

      let block = rows.slice(index, blockEnd);
      let children = block.slice(1);

      if (children.length > 0) {
        block = [
          block[0],
          ...this.sortRowsAtDepth({
            rows: children,
            depth: depth + 1,
            field: field,
            direction: direction
          })
        ];
      }

      blocks.push(block);
      index = blockEnd;
    }

    return blocks
      .sort((a, b) =>
        this.compareRows({
          a: a[0],
          b: b[0],
          field: field,
          direction: direction
        })
      )
      .flat();
  }

  private compareRows(item: {
    a: PivotTableRow;
    b: PivotTableRow;
    field: string;
    direction: PivotSortDirection;
  }) {
    let { a, b, field, direction } = item;
    let aValue = a[field];
    let bValue = b[field];
    let aIsEmpty = aValue === null || aValue === undefined || aValue === '';
    let bIsEmpty = bValue === null || bValue === undefined || bValue === '';

    if (aIsEmpty && bIsEmpty) {
      return 0;
    }

    if (aIsEmpty) {
      return 1;
    }

    if (bIsEmpty) {
      return -1;
    }

    let directionMultiplier = direction === 'desc' ? -1 : 1;

    return aValue > bValue
      ? directionMultiplier
      : aValue < bValue
        ? -directionMultiplier
        : 0;
  }

  private getSortModel() {
    let results = this.grid?.query?.('sort:get-model', null);
    let firstResult = Array.isArray(results) ? results[0] : [];

    return Array.isArray(firstResult)
      ? (firstResult as Array<{ field: string; direction: PivotSortDirection }>)
      : [];
  }

  private getRowDepth(item: { row: PivotTableRow }) {
    let { row } = item;
    let depth = row.__pivotDepth;

    return typeof depth === 'number' ? depth : 0;
  }

  private isPivotField(item: { field: string }) {
    let { field } = item;

    return (
      field === '__pivotLabel' ||
      field === '__pivotTotal' ||
      field.includes('|')
    );
  }
}

const pivotIndentWidth = (20 * 2) / 3;

@Component({
  standalone: false,
  selector: 'm-chart-pivot-table',
  templateUrl: './chart-pivot-table.component.html'
})
export class ChartPivotTableComponent implements OnChanges, OnDestroy {
  private static themeLinkId = 'mprove-toolbox-grid-theme';
  private pendingColumnResizeDetail?: ColumnResizeDetail;
  private mconfigFieldById = new Map<string, MconfigField>();
  private pivotValueFieldIds: string[] = [];
  private pivotValueFieldIdSet = new Set<string>();
  private pivotValueFormatMetadataByFieldId = new Map<
    string,
    PivotValueFormatMetadata
  >();
  private formattedPivotValueCache = new Map<string, string>();

  @Input()
  chart: MconfigChart;

  @Input()
  mconfigFields: MconfigField[];

  @Input()
  qData: QDataRow[];

  @Output()
  chartPartChange = new EventEmitter<MconfigChart>();

  rows: PivotTableRow[] = [];
  gridConfig: GridConfig<PivotTableRow>;

  readonly isPivotReady: WritableSignal<boolean> = signal(false);

  private revealFrame = 0;

  measureListHeader: string;
  showMeasureListHeader: boolean;
  dimensionListHeader: string;
  measureHeaderItems: PivotHeaderItem[] = [];
  dimensionHeaderItems: PivotHeaderItem[] = [];

  customStyles: string = `
      :host {
        --tbw-grid-font-family: 'Montserrat', sans-serif;
      }

      .tbw-grid-root,
      .header-row .cell,
      .data-grid-row .cell,
      .pivot-group-row .cell,
      .pivot-leaf-row .cell,
      .pivot-grand-total-row .cell,
      .pivot-label,
      .pivot-count {
        color: var(--tbw-color-fg);
        font-family: 'Montserrat', sans-serif;
      }

      .header-row .cell,
      .data-grid-row .cell {
        border-right: 1px solid var(--data-table-gridline-color);
        border-bottom: 1px solid var(--data-table-gridline-color);
        padding-left: ${pivotIndentWidth}px;
        padding-block: 0;
      }

      .header-row .cell {
        align-items: flex-start;
        font-size: calc(1rem * 2 / 3);
        padding-block: calc(8px * 2 / 3);
      }

      .header-row .cell .sort-indicator {
        align-items: center;
        align-self: center;
        border-radius: var(--mprove-radius-medium);
        color: #64748b;
        display: inline-flex;
        flex: none;
        height: calc(32px * 2 / 3);
        justify-content: center;
        margin-left: calc(8px * 2 / 3);
        opacity: 0;
        width: calc(32px * 2 / 3);
      }

      .header-row .cell .sort-indicator:hover {
        background: var(--m-basic-hover);
      }

      .header-row .cell .resize-handle {
        cursor: ew-resize;
      }

      .header-row .cell:hover .sort-indicator {
        opacity: 1;
      }

      .header-row .cell[aria-sort='ascending'] .sort-indicator,
      .header-row .cell[aria-sort='descending'] .sort-indicator {
        color: #3b82f6;
        opacity: 1;
      }

      .header-row .cell:first-child,
      .data-grid-row .cell:first-child {
        border-left: 1px solid var(--data-table-gridline-color);
      }

      .header-row .cell {
        border-top: 1px solid var(--data-table-gridline-color);
      }

      .header-row .cell:first-child {
        border-start-start-radius: var(--mprove-radius-medium);
      }

      .header-row .cell:last-child {
        border-start-end-radius: var(--mprove-radius-medium);
      }

      .data-grid-row:last-child .cell:first-child {
        border-end-start-radius: var(--mprove-radius-medium);
      }

      .data-grid-row:last-child .cell:last-child {
        border-end-end-radius: var(--mprove-radius-medium);
      }

      .pivot-group-row .cell:not(:first-child),
      .pivot-leaf-row .cell:not(:first-child),
      .pivot-grand-total-row .cell:not(:first-child) {
        justify-content: flex-end;
        text-align: right;
      }

      .header,
      .pivot-group-row,
      .pivot-group-row:hover {
        background: transparent !important;
      }

      .header-row,
      .data-grid-row,
      .pivot-group-row,
      .pivot-leaf-row,
      .pivot-grand-total-row {
        width: fit-content;
        min-width: 100%;
      }

      .header-row .cell {
        --header-fill: #b6e1bc;
        background: var(--header-fill) padding-box !important;
      }

      .header-row .cell:first-child {
        --header-fill: #cdecfe;
      }

      .header-row .cell:not(:last-child) {
        border-right-color: color-mix(in srgb, var(--header-fill), var(--data-table-header-shade));
      }

      .pivot-group-row .cell,
      .pivot-group-row:hover .cell {
        background: var(--tbw-pivot-group-bg, var(--tbw-color-row-alt)) !important;
      }

      .tbw-grid-content {
        column-gap: var(--table-scrollbar-gap);
        flex: 0 1 auto;
        width: fit-content;
        max-width: 100%;
      }

      .tbw-scroll-area {
        overflow-x: scroll;
        padding-bottom: var(--table-scrollbar-gap);
      }

      @supports not selector(::-webkit-scrollbar) {
        .tbw-scroll-area,
        .faux-vscroll {
          scrollbar-width: thin;
          scrollbar-color: var(--scrollbar-thumb-color) transparent;
        }
      }

      .faux-vscroll {
        background: transparent !important;
        margin-block: var(--pivot-header-height, 0px) var(--table-scrollbar-inset);
        width: var(--mprove-scrollbar-size);
      }

      .faux-vscroll-spacer {
        /* The grid includes the header and bottom padding in its spacer. */
        margin-top: calc(0px - var(--pivot-header-height, 0px) - var(--table-scrollbar-gap));
        background: transparent !important;
      }

      .tbw-scroll-area::-webkit-scrollbar,
      .faux-vscroll::-webkit-scrollbar {
        height: var(--mprove-scrollbar-size);
        width: var(--mprove-scrollbar-size);
      }

      .tbw-scroll-area::-webkit-scrollbar-thumb,
      .faux-vscroll::-webkit-scrollbar-thumb {
        background: var(--scrollbar-thumb-color);
        border-radius: var(--scrollbar-thumb-shape);
      }

      .tbw-scroll-area::-webkit-scrollbar-thumb:hover,
      .faux-vscroll::-webkit-scrollbar-thumb:hover {
        background: var(--scrollbar-thumb-hover-color);
      }

      @media (hover: hover) {
        .tbw-grid-content:not(:hover) :is(.tbw-scroll-area, .faux-vscroll) {
          @supports not selector(::-webkit-scrollbar) {
            scrollbar-color: transparent transparent;
          }

          &::-webkit-scrollbar-thumb {
            background: transparent;
          }
        }
      }

      .tbw-scroll-area::-webkit-scrollbar-track,
      .faux-vscroll::-webkit-scrollbar-track {
        background: transparent;
      }

      .m-pivot-generated-header,
      .m-pivot-row-group-header {
        display: block;
        font-family: 'Montserrat', sans-serif;
        font-size: calc(1rem * 2 / 3);
        line-height: 1.5;
        text-align: left;
      }

      .m-pivot-generated-header > span,
      .m-pivot-row-group-header-line {
        direction: rtl;
        display: block;
        font-weight: 400;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .header-row .cell[data-field='__pivotLabel'] {
        display: flex;
        gap: 0;
      }

      .m-pivot-column-header-prefix {
        font-family: 'Montserrat', sans-serif;
        font-weight: 400;
      }

      .m-pivot-column-header-measure {
        color: var(--mprove-text-color);
        font-family: 'Montserrat', sans-serif;
      }

      .m-pivot-column-header-measure > bdi,
      .m-pivot-row-group-header-line .m-pivot-column-header-measure {
        font-weight: 600;
      }

      .m-pivot-column-header-dimension {
        font-family: 'Montserrat', sans-serif;
        font-weight: 400;
      }

      .pivot-group-row .cell:not(:first-child) {
        color: transparent !important;
      }

      .pivot-group-row .cell:not(:first-child) * {
        visibility: hidden !important;
      }

      .pivot-group-row .pivot-toggle {
        display: none;
      }

      .pivot-group-row .pivot-label {
        margin-left: ${pivotIndentWidth}px;
      }

      /* The grid adds a fixed 20px to leaf cells beyond the depth indent. */
      .pivot-leaf-row .pivot-label {
        margin-left: calc(${pivotIndentWidth}px - 20px);
      }

      .pivot-group-row .pivot-count {
        display: none;
      }
    `;

  constructor(
    private dataService: DataService,
    private structQuery: StructQuery
  ) {}

  ngOnChanges() {
    this.preparePivotCaches();
    this.rows = this.makeRows();
    this.measureHeaderItems = this.makeMeasureHeaderItems();
    this.measureListHeader = this.measureHeaderItems
      .map(headerItem => headerItem.text)
      .join(', ');
    this.showMeasureListHeader = this.hasColumnDimensions();
    this.dimensionHeaderItems = this.makeDimensionHeaderItems();
    this.dimensionListHeader = this.dimensionHeaderItems
      .map(headerItem => headerItem.text)
      .join(', ');
    this.gridConfig = this.makeGridConfig();
    // this.setThemeStylesheet();
  }

  onPivotRender(): void {
    if (this.isPivotReady()) {
      return;
    }

    // Wait for a frame without a grid render while pivot columns and rows settle.
    cancelAnimationFrame(this.revealFrame);

    this.revealFrame = requestAnimationFrame(() => {
      this.revealFrame = requestAnimationFrame(() =>
        this.isPivotReady.set(true)
      );
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.revealFrame);
  }

  pivotColumnResize(item: { field: string; width: number }): void {
    let { field, width } = item;

    let roundedWidth: number = Math.round(width);

    let currentWidth: number =
      field === '__pivotLabel'
        ? this.getPivotFirstColumnWidth()
        : this.getPivotValueColumnsWidth();

    this.pendingColumnResizeDetail =
      Number.isFinite(roundedWidth) && roundedWidth !== currentWidth
        ? { field: field, width: roundedWidth }
        : undefined;
  }

  applyPendingColumnResize(): void {
    if (!this.pendingColumnResizeDetail) {
      return;
    }

    let { field, width } = this.pendingColumnResizeDetail;

    this.pendingColumnResizeDetail = undefined;

    if (field === '__pivotLabel') {
      this.chart.firstColumnWidth = width;
      this.gridConfig = this.makeGridConfig();
      this.chartPartChange.emit(<MconfigChart>{ firstColumnWidth: width });
      return;
    }

    if (this.isPivotValueColumn({ field: field })) {
      this.chart.valueColumnsWidth = width;
      this.gridConfig = this.makeGridConfig();
      this.chartPartChange.emit(<MconfigChart>{ valueColumnsWidth: width });
    }
  }

  private makeRows() {
    return (this.qData || []).map(row => {
      let pivotRow: PivotTableRow = {};

      this.mconfigFields.forEach(field => {
        let cell = row[field.id];
        let formattedValue = cell?.valueFmt ?? cell?.value;

        pivotRow[field.id] = this.pivotValueFieldIdSet.has(field.id)
          ? Number(cell?.value)
          : formattedValue;
      });

      return pivotRow;
    });
  }

  private makeGridConfig(): GridConfig<PivotTableRow> {
    return {
      rowHeight: 22,
      icons: {
        sortAsc: this.makeSortIcon({ desc: false }),
        sortDesc: this.makeSortIcon({ desc: true }),
        sortNone: this.makeSortIcon({ desc: true })
      },
      columns: this.mconfigFields.map(field => ({
        field: field.id,
        header: field.groupLabel
          ? `${field.groupLabel} - ${field.label}`
          : field.label,
        sortable: true,
        resizable: true
      })),
      plugins: [
        new PivotGeneratedHeaderPlugin({
          hasColumnDimensions: this.hasColumnDimensions(),
          valueColumnsWidth: this.getPivotValueColumnsWidth(),
          firstColumnWidth: this.getPivotFirstColumnWidth(),
          measureHeaders: this.makePivotMeasureHeaders(),
          measureLabels: this.makePivotMeasureLabels(),
          pivotColumnOrder: this.makePivotColumnOrder(),
          pivotValueFields: this.pivotValueFieldIds,
          rowHeaders: (this.chart.pivotRows || []).map(fieldId => {
            let field = this.mconfigFieldById.get(fieldId);

            return {
              label: field?.label || fieldId,
              prefix: this.getPivotFieldPrefixes({ fieldId: fieldId })
            };
          })
        }),
        new PivotAlwaysExpandedPlugin({
          enabled: (this.chart.pivotRows || []).length > 1
        }),
        new PivotDescFirstSortPlugin(),
        new PivotEmptyLastSortPlugin()
      ],
      features: {
        shell: {
          header: {
            visible: false
          },
          toolPanel: {
            initialState: 'closed'
          }
        },
        multiSort: {
          maxSortColumns: 1,
          showSortIndex: false
        },
        pivot: {
          indentWidth: pivotIndentWidth,
          rowGroupFields: this.chart.pivotRows || [],
          columnGroupFields: this.chart.pivotColumns || [],
          animation: false,
          valueFields: (this.chart.pivotValues || []).map(pivotValue => ({
            field: pivotValue.field,
            aggFunc: 'sum',
            format: (value: number) =>
              this.formatPivotValue(pivotValue.field, value)
          })),
          showTotals: false,
          showGrandTotal: false,
          defaultExpanded: true,
          showToolPanel: false
        }
      }
    };
  }

  private makeSortIcon(item: { desc: boolean }) {
    let { desc } = item;
    let transform = desc ? 'rotate(90deg) scaleX(-1)' : 'rotate(90deg)';

    return `
      <svg
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="currentColor"
        style="height: calc(20px * 2 / 3); width: calc(20px * 2 / 3); transform: ${transform};"
      >
        <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
      </svg>
    `;
  }

  private makeMeasureHeaderItems() {
    return (this.chart.pivotValues || [])
      .map(pivotValue => {
        let field = this.mconfigFieldById.get(pivotValue.field);
        let name =
          // pivotValue.label ||
          field?.label || pivotValue.field;
        let prefixes = field ? [field.topLabel, field.groupLabel] : [];
        let parts = [
          ...prefixes
            .filter(label => !!label)
            .map(label => ({ label: label, isName: false })),
          { label: name, isName: true }
        ];

        return {
          text: parts.map(part => part.label).join(' '),
          parts: parts
        };
      })
      .filter(headerItem => !!headerItem.text);
  }

  private makeDimensionHeaderItems() {
    return (this.chart.pivotColumns || [])
      .map(fieldId => {
        let field = this.mconfigFieldById.get(fieldId);

        if (!field) {
          return {
            text: fieldId,
            parts: [{ label: fieldId, isName: true }]
          };
        }

        let parts = [
          ...[field.topLabel, field.groupLabel]
            .filter(label => !!label)
            .map(label => ({ label: label, isName: false })),
          { label: field.label, isName: true }
        ];

        return {
          text: parts.map(part => part.label).join(' '),
          parts: parts
        };
      })
      .filter(headerItem => !!headerItem.text);
  }

  private makePivotMeasureLabels() {
    let labels: Record<string, string> = {};

    (this.chart.pivotValues || []).forEach(pivotValue => {
      let field = this.mconfigFieldById.get(pivotValue.field);

      labels[pivotValue.field] =
        // pivotValue.label ||
        field?.label || pivotValue.field;
    });

    return labels;
  }

  private makePivotMeasureHeaders() {
    let headers: Record<string, PivotFieldHeader> = {};

    (this.chart.pivotValues || []).forEach(pivotValue => {
      let field = this.mconfigFieldById.get(pivotValue.field);

      headers[pivotValue.field] = {
        label:
          // pivotValue.label ||
          field?.label || pivotValue.field,
        prefix: this.getPivotFieldPrefixes({ fieldId: pivotValue.field })
      };
    });

    return headers;
  }

  private hasColumnDimensions() {
    return (this.chart.pivotColumns || []).length > 0;
  }

  private isPivotValueColumn(item: { field: string }) {
    let { field } = item;
    let fieldParts = field.split('|');
    let valueField = fieldParts[fieldParts.length - 1];

    return this.pivotValueFieldIdSet.has(valueField);
  }

  private getPivotFirstColumnWidth() {
    return this.chart.firstColumnWidth || DEFAULT_PIVOT_FIRST_COLUMN_WIDTH;
  }

  private getPivotValueColumnsWidth() {
    return this.chart.valueColumnsWidth || DEFAULT_PIVOT_COLUMNS_WIDTH;
  }

  private makePivotColumnOrder() {
    let order: Record<string, number> = {};
    let pivotColumns = this.chart.pivotColumns || [];

    if (pivotColumns.length === 0) {
      return order;
    }

    this.rows.forEach(row => {
      let columnKey = pivotColumns
        .map(fieldId => String(row[fieldId] ?? ''))
        .join('|');

      if (order[columnKey] === undefined) {
        order[columnKey] = Object.keys(order).length;
      }
    });

    return order;
  }

  private getPivotFieldPrefixes(item: { fieldId: string }) {
    let { fieldId } = item;
    let field = this.mconfigFieldById.get(fieldId);

    return [field?.topLabel, field?.groupLabel].filter(label => !!label);
  }

  private preparePivotCaches() {
    this.mconfigFieldById = new Map<string, MconfigField>();
    this.pivotValueFieldIds = (this.chart.pivotValues || []).map(
      pivotValue => pivotValue.field
    );
    this.pivotValueFieldIdSet = new Set(this.pivotValueFieldIds);
    this.pivotValueFormatMetadataByFieldId = new Map<
      string,
      PivotValueFormatMetadata
    >();
    this.formattedPivotValueCache = new Map<string, string>();

    (this.mconfigFields || []).forEach(field => {
      this.mconfigFieldById.set(field.id, field);
    });

    let struct = this.structQuery.getValue();

    this.pivotValueFieldIds.forEach(fieldId => {
      let field = this.mconfigFieldById.get(fieldId);
      let fieldThousandsSeparatorTag = field?.mproveTags?.find(
        tag => tag.key === ('thousands_separator' satisfies FileParameter)
      );
      let thousandsSeparator =
        fieldThousandsSeparatorTag?.value ??
        struct.mproveConfig.thousandsSeparator;
      let formatNumber =
        field?.formatNumber || struct.mproveConfig.formatNumber || undefined;

      this.pivotValueFormatMetadataByFieldId.set(fieldId, {
        currencyPrefix:
          field?.currencyPrefix ||
          struct.mproveConfig.currencyPrefix ||
          undefined,
        currencySuffix:
          field?.currencySuffix ||
          struct.mproveConfig.currencySuffix ||
          undefined,
        formatNumber: formatNumber,
        thousandsSeparator: thousandsSeparator
      });
    });
  }

  private formatPivotValue(fieldId: string, value: number) {
    let cacheKey = `${fieldId}::${value}`;
    let cachedValue = this.formattedPivotValueCache.get(cacheKey);

    if (cachedValue !== undefined) {
      return cachedValue;
    }

    let metadata = this.pivotValueFormatMetadataByFieldId.get(fieldId);

    if (!metadata) {
      return String(value);
    }

    if (!metadata.formatNumber) {
      let formattedValue = Number(value)
        .toLocaleString()
        .split(',')
        .join(metadata.thousandsSeparator);

      this.formattedPivotValueCache.set(cacheKey, formattedValue);

      return formattedValue;
    }

    let formattedValue = this.dataService.d3FormatValue({
      value: value,
      formatNumber: metadata.formatNumber,
      fieldResult: 'number',
      currencyPrefix: metadata.currencyPrefix,
      currencySuffix: metadata.currencySuffix,
      thousandsSeparator: metadata.thousandsSeparator
    });

    this.formattedPivotValueCache.set(cacheKey, formattedValue);

    return formattedValue;
  }

  // private setThemeStylesheet() {
  //   let theme = this.chart.pivotTheme || 'standard';
  //   let href = `/assets/toolbox-grid-themes/dg-theme-${theme}.css`;

  //   let link = document.getElementById(
  //     ChartPivotTableComponent.themeLinkId
  //   ) as HTMLLinkElement;

  //   if (!link) {
  //     link = document.createElement('link');
  //     link.id = ChartPivotTableComponent.themeLinkId;
  //     link.rel = 'stylesheet';
  //     document.head.appendChild(link);
  //   }

  //   if (link.href !== new URL(href, window.location.origin).href) {
  //     link.href = href;
  //   }
  // }
}
