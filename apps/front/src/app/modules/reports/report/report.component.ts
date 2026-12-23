import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  ViewChild
} from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import {
  ColDef,
  ColumnResizedEvent,
  GetRowIdParams,
  GridApi,
  GridReadyEvent,
  IRowNode,
  RangeSelectionChangedEvent,
  RowDragEndEvent,
  themeAlpine
} from 'ag-grid-community';
import { combineLatest, tap } from 'rxjs';
import { debounce } from 'throttle-debounce';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { Row } from '#common/types/blockml/parts/report/row/row';
import type { DataRow } from '#common/types/front/report/row/data-row';
import type { TimeSpec } from '#common/types/shared/time/timespec';
import { ReportQuery } from '#front/app/queries/report.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ReportService } from '#front/app/services/report.service';
import { UiService } from '#front/app/services/ui.service';
import { ChartHeaderComponent } from './chart-header/chart-header.component';
import { ChartRendererComponent } from './chart-renderer/chart-renderer.component';
import { DataRendererComponent } from './data-renderer/data-renderer.component';
import { MetricHeaderComponent } from './metric-header/metric-header.component';
import { MetricRendererComponent } from './metric-renderer/metric-renderer.component';
import { MiniChartHeaderComponent } from './mini-chart-header/mini-chart-header.component';
import { MiniChartRendererComponent } from './mini-chart-renderer/mini-chart-renderer.component';
import { RowIdHeaderComponent } from './row-id-header/row-id-header.component';
import { RowIdRendererComponent } from './row-id-renderer/row-id-renderer.component';
import { StatusHeaderComponent } from './status-header/status-header.component';
import { StatusRendererComponent } from './status-renderer/status-renderer.component';

const subDayTimeSpecs = ['timestamps', 'minutes', 'hours'] satisfies TimeSpec[];

const reportGridRowHeight = 28;

// AG Grid reserves this space for the center viewport before unpinning columns.
const reportGridMinCenterWidth = 50;

@Component({
  standalone: false,
  selector: 'm-report',
  styleUrls: ['report.component.scss'],
  templateUrl: './report.component.html'
})
export class ReportComponent {
  gridTheme = themeAlpine.withParams({
    wrapperBorder: '1px solid var(--table-outline-color)',
    wrapperBorderRadius: 'var(--mprove-radius-medium)',
    headerRowBorder: '1px solid var(--table-header-divider-color)',
    headerColumnBorder: { ref: 'columnBorder' },
    headerColumnResizeHandleColor: 'transparent',
    pinnedColumnBorder: { ref: 'wrapperBorder' },
    columnBorder:
      '1px solid color-mix(in srgb, var(--ui-line-color) 60%, transparent)',
    rowBorder: '1px solid var(--ui-line-color)',
    headerBackgroundColor: 'var(--table-header-background)',
    headerFontFamily: 'arial, sans-serif',
    headerFontSize: 11.33,
    fontFamily: 'Montserrat',
    fontSize: 11.33,
    dataFontSize: 11.33,
    cellHorizontalPadding: 11,
    rowHeight: reportGridRowHeight,
    rowHoverColor: 'transparent',
    oddRowBackgroundColor: 'rgb(0, 0, 0, 0)',
    backgroundColor: 'rgb(0, 0, 0, 0)',
    rangeSelectionBorderColor: 'rgb(0, 0, 0, 0)',
    focusShadow: 'none'
  });

  overlayNoRowsTemplate = `
    <span class="font-ms text-lg font-medium text-s1">
      Select + in the first column to add a row
    </span>
  `;

  updateColumnSizes = debounce(
    300,
    paramsColumn => {
      if (isDefined(this.agGridApi)) {
        let columns = this.agGridApi.getColumns();

        let nameColumn = columns.find(x => x.getColId() === 'name');

        let uiState = this.uiQuery.getValue();

        this.uiQuery.updatePart({
          metricsColumnNameWidth: nameColumn.getActualWidth(),
          metricsTimeColumnsNarrowWidth:
            ['name', 'parameters'].indexOf(paramsColumn.colId) > -1
              ? uiState.metricsTimeColumnsNarrowWidth
              : subDayTimeSpecs.some(
                    candidate => candidate === uiState.timeSpec
                  )
                ? uiState.metricsTimeColumnsNarrowWidth
                : paramsColumn.getActualWidth(),
          metricsTimeColumnsWideWidth:
            ['name', 'parameters'].indexOf(paramsColumn.colId) > -1
              ? uiState.metricsTimeColumnsWideWidth
              : subDayTimeSpecs.some(
                    candidate => candidate === uiState.timeSpec
                  )
                ? paramsColumn.getActualWidth()
                : uiState.metricsTimeColumnsWideWidth
        });

        uiState = this.uiQuery.getValue();
      }
    },
    { atBegin: false }
  );

  rowCssClasses = ['group'];

  data: DataRow[];

  columns: ColDef<DataRow>[] = [
    {
      field: 'rowId',
      resizable: false,
      pinned: 'left',
      width: 48,
      headerName: 'Row',
      headerClass: '!px-0',
      headerComponent: RowIdHeaderComponent,
      cellClass: 'report-row-id-cell',
      cellRenderer: RowIdRendererComponent
    },
    {
      field: 'name',
      pinned: 'left',
      minWidth: 160,
      autoHeight: true,
      headerComponent: MetricHeaderComponent,
      cellClass: 'report-metric-cell',
      cellClassRules: {
        'report-metric-cell-hoverable': params =>
          params.data?.showMetricsParameters !== true
      },
      cellRenderer: MetricRendererComponent
    },
    {
      field: 'chart' as any,
      pinned: 'left',
      resizable: false,
      width: 50,
      headerComponent: ChartHeaderComponent,
      cellClass: 'report-chart-cell',
      cellRenderer: ChartRendererComponent
    }
  ];

  miniChartColumn: ColDef<DataRow> = {
    field: 'mini-chart' as any,
    pinned: 'right',
    resizable: false,
    width: 120,
    headerComponent: MiniChartHeaderComponent,
    cellRenderer: MiniChartRendererComponent
  };

  statusColumn: ColDef<DataRow> = {
    field: 'status' as any,
    pinned: 'right',
    resizable: false,
    width: 84,
    headerComponent: StatusHeaderComponent,
    cellRenderer: StatusRendererComponent
  };

  columnTypes = {
    running: {}
  };

  columnDefs: ColDef<DataRow>[] = [...this.columns, this.statusColumn];
  timeColumns: ColDef<DataRow>[] = [];
  firstDataTimeColumnIndex: number;
  lastDataTimeColumnIndex: number;

  defaultColDef: ColDef<DataRow> = {
    sortable: false,
    suppressMovable: true,
    resizable: true,
    editable: false,
    suppressHeaderKeyboardEvent: params => true,
    suppressKeyboardEvent: params => true
  };

  agGridApi: GridApi<DataRow>;

  report: ReportX;
  report$ = combineLatest([
    this.reportQuery.select(),
    this.uiQuery.timeColumnsNarrowWidth$,
    this.uiQuery.timeColumnsWideWidth$,
    this.uiQuery.showMetricsParameters$,
    this.uiQuery.showMiniCharts$
  ]).pipe(
    tap(
      ([
        report,
        timeColumnsNarrowWidth,
        timeColumnsWideWidth,
        showMetricsParameters, // used in check update data
        showMiniCharts
      ]: [ReportX, number, number, boolean, boolean]) => {
        this.report = report;

        let uiState = this.uiQuery.getValue();

        let nameColumn = this.columns.find(c => c.field === 'name');

        nameColumn.width = uiState.metricsColumnNameWidth;

        this.timeColumns = this.report.columns.map(column => {
          let columnDef: ColDef<DataRow> = {
            field: `${column.columnId * 1000}` as any,
            headerName: column.label,
            cellRenderer: DataRendererComponent,
            cellClass: 'report-data-cell',
            type: 'numericColumn',
            width: subDayTimeSpecs.some(
              candidate => candidate === uiState.timeSpec
            )
              ? timeColumnsWideWidth
              : timeColumnsNarrowWidth,
            minWidth: 80,
            maxWidth: 300,
            resizable: true
          };

          return columnDef;
        });

        this.firstDataTimeColumnIndex = this.timeColumns.findIndex(
          timeColumn => {
            let columnRow = this.report.rows.find(row => {
              let rowRecord = row.records.find(
                record => record.key * 1000 === Number(timeColumn.field)
              );

              return (
                isDefined(rowRecord) && isDefinedAndNotEmpty(rowRecord.value)
              );
            });

            return isDefined(columnRow);
          }
        );

        let timeColumnsReversed = [...this.timeColumns].reverse();

        let lastDataTimeColumnIndexReversed = timeColumnsReversed.findIndex(
          timeColumn => {
            let columnRow = this.report.rows.find(row => {
              let rowRecord = row.records.find(
                record => record.key * 1000 === Number(timeColumn.field)
              );

              return (
                isDefined(rowRecord) && isDefinedAndNotEmpty(rowRecord.value)
              );
            });

            return isDefined(columnRow);
          }
        );

        this.lastDataTimeColumnIndex =
          isDefined(lastDataTimeColumnIndexReversed) &&
          lastDataTimeColumnIndexReversed > -1
            ? this.timeColumns.length - 1 - lastDataTimeColumnIndexReversed
            : -1;

        let trimmedTimeColumns = this.report.isTimeColumnsLimitExceeded
          ? this.timeColumns
          : this.firstDataTimeColumnIndex > 0
            ? this.timeColumns.filter(
                (c, i) =>
                  i >= this.firstDataTimeColumnIndex &&
                  i <= this.lastDataTimeColumnIndex
              )
            : this.timeColumns;

        let runningQueriesLength = this.report.rows
          .filter(row => isDefined(row.query))
          .map(row => row.query.status)
          .filter(status => status === 'Running').length;

        this.statusColumn.type =
          runningQueriesLength > 0 ? 'running' : undefined;

        this.columnDefs =
          showMiniCharts === true
            ? [
                ...this.columns,
                ...trimmedTimeColumns,
                this.miniChartColumn,
                this.statusColumn
              ]
            : [...this.columns, ...trimmedTimeColumns, this.statusColumn];

        this.checkUpdateData();
      }
    )
  );

  checkUpdateData() {
    let showMetricsParameters = this.uiQuery.getValue().showMetricsParameters;

    let newData = this.report.rows.map((row: Row) => {
      let dataRow: DataRow = Object.assign({}, row, <DataRow>{
        showMetricsParameters: showMetricsParameters
      });

      row.records.forEach(record => {
        let column = this.report.columns.find(c => c.columnId === record.key);

        record.columnLabel = column?.label;

        if (isDefined(record.columnLabel)) {
          (dataRow as any)[record.key * 1000] = record.value;
        }
      });

      return dataRow;
    });

    if (isDefined(this.agGridApi)) {
      this.agGridApi.setGridOption('rowData', newData);

      this.data = newData;

      this.scheduleGridFit();

      this.updateRepChartData();
    }

    this.cd.detectChanges();
  }

  @ViewChild(AgGridAngular, { read: ElementRef, static: true })
  private reportGrid: ElementRef<HTMLElement>;

  readonly gridScrollbarSize = 6;

  gridHeight?: number;

  gridWidth?: number;

  isHorizontalOverflow = false;

  isVerticalOverflow = false;

  isGridFitReady = false;

  private gridFitFrame?: number;

  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  constructor(
    private cd: ChangeDetectorRef,
    private reportQuery: ReportQuery,
    private reportService: ReportService,
    private uiQuery: UiQuery,
    private uiService: UiService
  ) {}

  getRowId(params: GetRowIdParams<DataRow>) {
    return params.data.rowId;
  }

  updateRepChartData(): void {
    this.uiQuery.updatePart({
      gridData: this.data,
      repChartData: {
        rows: this.data,
        columns: this.report.columns,
        firstDataTimeColumnIndex: this.firstDataTimeColumnIndex,
        lastDataTimeColumnIndex: this.lastDataTimeColumnIndex
      }
    });
  }

  onRangeSelectionChanged(event: RangeSelectionChangedEvent<DataRow>) {}

  onGridReady(params: GridReadyEvent<DataRow>) {
    this.agGridApi = params.api;

    let grid: HTMLElement = this.reportGrid.nativeElement;

    let observer: ResizeObserver = new ResizeObserver(() =>
      this.scheduleGridFit()
    );

    let centerViewport: HTMLElement = grid.querySelector(
      '.ag-center-cols-viewport'
    );

    let bodyViewport: HTMLElement = grid.querySelector('.ag-body-viewport');

    observer.observe(grid.parentElement);

    if (isDefined(centerViewport) && isDefined(bodyViewport)) {
      observer.observe(centerViewport);
      observer.observe(bodyViewport);
    }

    this.destroyRef.onDestroy(() => {
      observer.disconnect();

      if (isDefined(this.gridFitFrame)) {
        cancelAnimationFrame(this.gridFitFrame);
      }
    });

    this.uiQuery.updatePart({ gridApi: this.agGridApi });

    if (isDefined(this.report)) {
      this.checkUpdateData();
    }

    this.scheduleGridFit();

    this.cd.detectChanges();
  }

  scheduleGridFit(): void {
    if (
      isDefined(this.gridFitFrame) ||
      !isDefined(this.agGridApi) ||
      !isDefined(this.data)
    ) {
      return;
    }

    this.gridFitFrame = requestAnimationFrame(() => {
      this.gridFitFrame = undefined;

      if (this.agGridApi.isDestroyed()) {
        return;
      }

      let grid: HTMLElement = this.reportGrid.nativeElement;

      let header: HTMLElement = grid.querySelector('.ag-header');

      let availableWidth: number = grid.parentElement.clientWidth;

      let availableHeight: number = grid.parentElement.clientHeight;

      if (!isDefined(header) || availableWidth === 0 || availableHeight === 0) {
        return;
      }

      let contentWidth = 0;

      let pinnedWidth = 0;

      this.agGridApi.getAllDisplayedColumns().forEach(column => {
        let columnWidth: number = column.getActualWidth();

        contentWidth += columnWidth;

        if (column.isPinned()) {
          pinnedWidth += columnWidth;
        }
      });

      let rowCount: number = this.agGridApi.getDisplayedRowCount();

      let lastRow: IRowNode<DataRow> =
        rowCount > 0
          ? this.agGridApi.getDisplayedRowAtIndex(rowCount - 1)
          : undefined;

      let contentHeight: number =
        isDefined(lastRow?.rowTop) && isDefined(lastRow?.rowHeight)
          ? lastRow.rowTop + lastRow.rowHeight
          : (rowCount === 0 ? 2 : rowCount) * reportGridRowHeight;

      let headerHeight: number = header.offsetHeight;

      let fittedWidth: number = contentWidth + this.gridScrollbarSize;

      let isHorizontalOverflow: boolean = fittedWidth > availableWidth;

      let horizontalScrollbarHeight: number = isHorizontalOverflow
        ? this.gridScrollbarSize
        : 0;

      let heightWithHeader: number = contentHeight + headerHeight;

      let isVerticalOverflow: boolean =
        heightWithHeader + horizontalScrollbarHeight > availableHeight;

      let minGridWidth: number =
        pinnedWidth + reportGridMinCenterWidth + this.gridScrollbarSize;

      let minGridHeight: number =
        headerHeight + reportGridRowHeight + horizontalScrollbarHeight;

      let bottomGap: number = isVerticalOverflow
        ? Math.min(16, Math.max(0, availableHeight - minGridHeight))
        : 0;

      let gridWidth: number = Math.min(
        Math.max(fittedWidth, minGridWidth),
        availableWidth
      );

      let gridHeight: number = Math.min(
        heightWithHeader + horizontalScrollbarHeight,
        availableHeight - bottomGap
      );

      if (
        gridWidth === this.gridWidth &&
        gridHeight === this.gridHeight &&
        isHorizontalOverflow === this.isHorizontalOverflow &&
        isVerticalOverflow === this.isVerticalOverflow
      ) {
        if (!this.isGridFitReady) {
          this.isGridFitReady = true;

          this.cd.markForCheck();
        }

        return;
      }

      this.gridWidth = gridWidth;
      this.gridHeight = gridHeight;
      this.isHorizontalOverflow = isHorizontalOverflow;
      this.isVerticalOverflow = isVerticalOverflow;

      this.cd.markForCheck();

      if (!this.isGridFitReady) {
        this.scheduleGridFit();
      }
    });
  }

  onColumnResized(params: ColumnResizedEvent<DataRow>) {
    if (isDefined(params.column)) {
      this.updateColumnSizes(params.column);
    }

    this.scheduleGridFit();
  }

  rowDragEndHandle(event: RowDragEndEvent<DataRow>): void {
    let gridApi = event.api;

    let rowIds: string[] = [];
    let displayedRowsCount = gridApi.getDisplayedRowCount();
    for (let i = 0; i < displayedRowsCount; i++) {
      let rowNode = gridApi.getDisplayedRowAtIndex(i);
      rowIds.push(rowNode.data.rowId);
    }

    let report = this.reportQuery.getValue();

    this.reportService.modifyRows({
      report: report,
      changeType: 'Move',
      rowChange: undefined,
      rowIds: rowIds,
      reportFields: report.fields,
      chart: undefined
    });
  }
}
