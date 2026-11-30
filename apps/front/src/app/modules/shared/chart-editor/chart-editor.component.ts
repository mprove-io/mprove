import type { CdkDragDrop } from '@angular/cdk/drag-drop';
import {
  Component,
  DestroyRef,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  DEFAULT_CHART_Y_AXIS,
  DEFAULT_PIVOT_COLUMNS_WIDTH,
  DEFAULT_PIVOT_FIRST_COLUMN_WIDTH
} from '#common/constants/mconfig-chart';
import {
  EMPTY_MCONFIG_FIELD,
  FORMAT_NUMBER_EXAMPLES
} from '#common/constants/top-front';
import { UI_CHART_TYPES } from '#common/constants/ui-chart-types';

import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { setChartSeries } from '#common/functions/set-chart-series/set-chart-series';
import type { MconfigField } from '#common/types/backend/parts/mconfig/mconfig-field';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { FieldClass } from '#common/types/blockml/parts/field/field-class';
import type { FieldResult } from '#common/types/blockml/parts/field/field-result';
import type { MconfigChart } from '#common/types/blockml/parts/mconfig/mconfig-chart';
import type { MconfigChartPivotValue } from '#common/types/blockml/parts/mconfig/mconfig-chart-pivot-value';
import type { ChartSeriesWithField } from '#common/types/front/chart/chart-series-with-field';
import type { EventChartDeleteYAxisElement } from '#common/types/front/chart/events/event-chart-delete-y-axis-element';
import type { EventChartSeriesElementUpdate } from '#common/types/front/chart/events/event-chart-series-element-update';
import type { EventChartToggleSeries } from '#common/types/front/chart/events/event-chart-toggle-series';
import type { EventChartToggleYAxisElement } from '#common/types/front/chart/events/event-chart-toggle-y-axis-element';
import type { EventChartYAxisElementUpdate } from '#common/types/front/chart/events/event-chart-y-axis-element-update';
import type { SeriesPart } from '#common/types/front/chart/series-part';
import type { PivotAxis } from '#front/app/modules/shared/chart-editor/pivot-axis';
import { ChartQuery } from '#front/app/queries/chart.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { ChartService } from '#front/app/services/chart.service';
import { DataService } from '#front/app/services/data.service';
import { FormatNumberService } from '#front/app/services/format-number.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { ReportService } from '#front/app/services/report.service';
import { StructService } from '#front/app/services/struct.service';
import type { SearchablePickerOption } from '../searchable-picker/searchable-picker.component';

const selectableFieldClasses = [
  'dimension',
  'measure',
  'calculation'
] satisfies FieldClass[];

@Component({
  standalone: false,
  selector: 'm-chart-editor',
  templateUrl: './chart-editor.component.html'
})
export class ChartEditorComponent implements OnChanges {
  @ViewChild('pivotValuesList', { static: false })
  pivotValuesListElement: ElementRef<HTMLDivElement>;

  @ViewChild('pivotRowDimensionsList', { static: false })
  pivotRowDimensionsListElement: ElementRef<HTMLDivElement>;

  @ViewChild('pivotColumnDimensionsList', { static: false })
  pivotColumnDimensionsListElement: ElementRef<HTMLDivElement>;

  pivotThemeList = [
    { value: 'standard', label: 'Standard' },
    { value: 'material', label: 'Material' },
    { value: 'bootstrap', label: 'Bootstrap' },
    { value: 'vibrant', label: 'Vibrant' },
    { value: 'contrast', label: 'Contrast' },
    { value: 'large', label: 'Large' }
  ];

  defaultPivotFirstColumnWidth = DEFAULT_PIVOT_FIRST_COLUMN_WIDTH;
  defaultPivotColumnsWidth = DEFAULT_PIVOT_COLUMNS_WIDTH;

  empty = EMPTY_MCONFIG_FIELD.topLabel;

  uiChartTypes = UI_CHART_TYPES;

  formatNumberExamples: any[] = FORMAT_NUMBER_EXAMPLES.map(x => {
    let struct = this.structQuery.getValue();

    x.output = this.dataService.d3FormatValue({
      value: x.input,
      formatNumber: x.id,
      fieldResult: 'number',
      currencyPrefix: struct.mproveConfig.currencyPrefix,
      currencySuffix: struct.mproveConfig.currencySuffix,
      thousandsSeparator: struct.mproveConfig.thousandsSeparator
    });

    return x;
  });

  @Input()
  chart: MconfigChart;

  @Input()
  queryId?: string;

  @Input()
  mconfigFields?: MconfigField[];

  @Input()
  seriesParts?: SeriesPart[];

  @Input()
  isReport: boolean;

  @Input()
  canAccessModel = true;

  @Input()
  report: ReportX;

  dimensionsMeasuresCalculations: MconfigField[];

  numbersDimensionsMeasuresCalculationsPlusEmpty: MconfigField[];
  numbersDimensionsMeasuresCalculations: MconfigField[];

  dimensions: MconfigField[];
  dimensionsPlusEmpty: MconfigField[];

  fieldByPickerValue = new Map<string, MconfigField>();
  xFieldOptions: SearchablePickerOption[];
  yFieldOptions: SearchablePickerOption[];
  sizeFieldOptions: SearchablePickerOption[];
  multiFieldOptions: SearchablePickerOption[];

  numbersMeasuresAndCalculations: MconfigField[];
  numbersMeasuresAndCalculationsPlusEmpty: MconfigField[];

  pivotValueColumns: MconfigField[] = [];
  pivotRowColumns: MconfigField[] = [];
  pivotColumnColumns: MconfigField[] = [];
  isPivotDrag = false;
  pivotValuesListHeight: string;
  pivotRowDimensionsListHeight: string;
  pivotColumnDimensionsListHeight: string;

  numbersYFields: MconfigField[];

  chartSeriesWithField: ChartSeriesWithField[];

  xFieldResult: FieldResult;

  chartFieldsIsExpanded = true;

  chartOptionsIsExpanded = false;

  xAxisIsExpanded = false;
  yAxisIsExpanded = true;
  seriesToggleExpandList: string[] = [];
  yAxisToggleExpandList: number[] = [];

  yAxisIndexList: number[] = [];

  isDebugPivot = false;

  constructor(
    private destroyRef: DestroyRef,
    private myDialogService: MyDialogService,
    private structService: StructService,
    private structQuery: StructQuery,
    private chartQuery: ChartQuery,
    private chartService: ChartService,
    private dataService: DataService,
    private reportService: ReportService,
    private formatNumberService: FormatNumberService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    this.yAxisIndexList = this.chart.yAxis.map((x, i) => i);

    if (this.isReport === false) {
      this.xFieldResult = this.mconfigFields.find(
        x => x.id === this.chart.xField
      )?.result;

      this.dimensionsMeasuresCalculations = this.mconfigFields.filter(x =>
        selectableFieldClasses.some(candidate => candidate === x.fieldClass)
      );

      this.numbersDimensionsMeasuresCalculations = this.mconfigFields.filter(
        x =>
          x.result === 'number' &&
          selectableFieldClasses.some(candidate => candidate === x.fieldClass)
      );

      this.numbersDimensionsMeasuresCalculationsPlusEmpty = [
        makeCopy(EMPTY_MCONFIG_FIELD),
        ...this.numbersDimensionsMeasuresCalculations
      ];

      this.dimensions = this.mconfigFields.filter(
        x => x.fieldClass === 'dimension'
      );

      this.dimensionsPlusEmpty = [
        makeCopy(EMPTY_MCONFIG_FIELD),
        ...this.dimensions
      ];

      this.numbersMeasuresAndCalculations = this.mconfigFields.filter(
        x =>
          x.result === 'number' &&
          (x.fieldClass === 'measure' || x.fieldClass === 'calculation')
      );

      this.pivotValueColumns = this.makePivotValueColumns();
      this.pivotRowColumns = this.makePivotDimensionColumns({
        fieldIds: this.chart.pivotRows || [],
        includeUnassigned: true
      });
      this.pivotColumnColumns = this.makePivotDimensionColumns({
        fieldIds: this.chart.pivotColumns || [],
        includeUnassigned: false
      });

      this.numbersMeasuresAndCalculationsPlusEmpty = [
        makeCopy(EMPTY_MCONFIG_FIELD),
        ...this.numbersMeasuresAndCalculations
      ];

      this.numbersYFields =
        this.chart.type === 'scatter'
          ? this.numbersDimensionsMeasuresCalculations
          : this.numbersMeasuresAndCalculations;

      this.fieldByPickerValue = new Map(
        this.mconfigFields.map(field => [field.id, field])
      );
      this.fieldByPickerValue.set('', EMPTY_MCONFIG_FIELD);

      this.xFieldOptions = this.makeFieldOptions({
        fields:
          this.chart.type === 'scatter'
            ? this.dimensionsMeasuresCalculations
            : this.dimensions
      });
      this.yFieldOptions = this.makeFieldOptions({
        fields: this.numbersMeasuresAndCalculations
      });
      this.sizeFieldOptions = this.makeFieldOptions({
        fields: this.numbersDimensionsMeasuresCalculationsPlusEmpty
      });
      this.multiFieldOptions = this.makeFieldOptions({
        fields: UI_CHART_TYPES.nullableMultiField.includes(this.chart.type)
          ? this.dimensionsPlusEmpty
          : this.dimensions
      });

      let seriesCopy = makeCopy(this.chart.series);

      this.chartSeriesWithField = seriesCopy
        .map(x => {
          let yField = this.numbersYFields.find(y => y.id === x.dataField);
          (x as ChartSeriesWithField).field = yField;
          return x as ChartSeriesWithField;
        })
        .sort((a, b) => {
          let sortedIds = this.numbersYFields.map(x => x.id);
          let aIndex = sortedIds.indexOf(a.dataField);
          let bIndex = sortedIds.indexOf(b.dataField);

          return aIndex > bIndex ? 1 : bIndex > aIndex ? -1 : 0;
        });
    } else {
      let seriesCopy = makeCopy(this.chart.series);

      this.chartSeriesWithField = seriesCopy
        .map(x => {
          let seriesPart = this.seriesParts.find(
            sp => sp.seriesRowId === x.dataRowId
          );
          if (isDefined(seriesPart)) {
            (x as ChartSeriesWithField).seriesName = seriesPart.seriesName;
            (x as ChartSeriesWithField).seriesRowName =
              seriesPart.seriesRowName;
            (x as ChartSeriesWithField).isMetric = seriesPart.isMetric;
            (x as ChartSeriesWithField).showMetricsModelName =
              seriesPart.showMetricsModelName;
            (x as ChartSeriesWithField).showMetricsTimeFieldName =
              seriesPart.showMetricsTimeFieldName;
            (x as ChartSeriesWithField).partNodeLabel =
              seriesPart.partNodeLabel;
            (x as ChartSeriesWithField).partFieldLabel =
              seriesPart.partFieldLabel;
            (x as ChartSeriesWithField).timeNodeLabel =
              seriesPart.timeNodeLabel;
            (x as ChartSeriesWithField).timeFieldLabel =
              seriesPart.timeFieldLabel;
            (x as ChartSeriesWithField).topLabel = seriesPart.topLabel;
          }
          return x as ChartSeriesWithField;
        })
        .sort((a, b) =>
          a.dataRowId > b.dataRowId ? 1 : b.dataRowId > a.dataRowId ? -1 : 0
        );
    }

    this.chartSeriesWithField = this.chartSeriesWithField.filter(series => {
      let isTypeEditable = UI_CHART_TYPES.seriesType.includes(series.type);

      let isYAxisIndexEditable = UI_CHART_TYPES.seriesYAxisIndex.includes(
        series.type
      );

      return isTypeEditable || isYAxisIndexEditable;
    });
  }

  getIsValid() {
    let isChartValid = false;

    // Legacy vertical bar chart validation (no longer a separate chart type):
    // if (this.chart.type === 'bar') {
    //   isChartValid =
    //     (this.chart.legend === false ||
    //       this.legendTitleForm.controls['legendTitle'].valid) &&
    //     (this.chart.xAxis === false ||
    //       this.chart.showXAxisLabel === false ||
    //       this.xAxisLabelForm.controls['xAxisLabel'].valid) &&
    //     (this.chart.yAxis === false ||
    //       this.chart.showYAxisLabel === false ||
    //       this.yAxisLabelForm.controls['yAxisLabel'].valid) &&
    //     this.yScaleMaxForm.controls['yScaleMax'].valid &&
    //     this.barPaddingForm.controls['barPadding'].valid &&
    //     this.formatNumberDataLabelForm.controls['formatNumberDataLabel']
    //       .valid &&
    //     this.formatNumberYAxisTickForm.controls['formatNumberYAxisTick'].valid;
    // }
    // else {
    isChartValid = true;
    // }

    return isChartValid;
  }

  chartEditorUpdateChart(item: { chartPart: MconfigChart; isCheck: boolean }) {
    let { chartPart, isCheck } = item;

    if (this.isReport === false) {
      let newMconfig = this.structService.makeMconfig();

      newMconfig.chart = Object.assign({}, newMconfig.chart, chartPart);

      newMconfig = setChartSeries({ mconfig: newMconfig });

      let isCheckPass = false;

      if (isCheck === true) {
        let isValid = this.getIsValid();

        if (isValid === true) {
          newMconfig.chart.isValid = true;
          isCheckPass = true;
        }
      }

      if (isCheck === false || isCheckPass === true) {
        // query not changed
        if (newMconfig.modelType === 'Malloy') {
          this.chartService.editChart({
            mconfig: newMconfig,
            isDraft: this.chartQuery.getValue().draft,
            chartId: this.chartQuery.getValue().chartId,
            queryOperation: {
              type: 'Get',
              timezone: newMconfig.timezone
            }
          });
        } else {
          this.chartService.editChart({
            mconfig: newMconfig,
            isDraft: this.chartQuery.getValue().draft,
            chartId: this.chartQuery.getValue().chartId
          });
        }
      }
    } else {
      let newChart = Object.assign({}, this.report.chart, chartPart);

      if (isCheck === true) {
        let isValid = this.getIsValid();
        if (isValid === true) {
          newChart.isValid = true;

          this.reportService.modifyRows({
            report: this.report,
            changeType: 'EditChart',
            rowChange: undefined,
            rowIds: undefined,
            reportFields: this.report.fields,
            chart: newChart
          });
        }
      } else {
        this.reportService.modifyRows({
          report: this.report,
          changeType: 'EditChart',
          rowChange: undefined,
          rowIds: undefined,
          reportFields: this.report.fields,
          chart: newChart
        });
      }
    }
  }

  makeFieldOptions(item: { fields: MconfigField[] }): SearchablePickerOption[] {
    let { fields } = item;

    let options: SearchablePickerOption[] = fields.map(field => ({
      value: field.id ?? '',
      label: [field.topLabel, field.groupLabel, field.label]
        .filter(Boolean)
        .join(' - ')
    }));

    return options;
  }

  xFieldChange(item: { xField: string }): void {
    let { xField } = item;

    let newChart: MconfigChart = <MconfigChart>{
      xField: xField
    };

    if (
      UI_CHART_TYPES.multiField.indexOf(this.chart.type) > -1 &&
      UI_CHART_TYPES.nullableMultiField.indexOf(this.chart.type) < 0
    ) {
      let newMultiFieldValue = this.dimensions.filter(x => x.id !== xField)[0]
        .id;

      newChart.multiField = newMultiFieldValue;
    }

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  yFieldsIsChecked(id: string) {
    return this.chart.yFields.findIndex(x => x === id) > -1;
  }

  yFieldsOnClick(id: string) {
    let index = this.chart.yFields.findIndex(x => x === id);

    let newChart: MconfigChart = <MconfigChart>{
      yFields:
        index > -1
          ? [
              ...this.chart.yFields.slice(0, index),
              ...this.chart.yFields.slice(index + 1)
            ]
          : [...this.chart.yFields, id]
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: true });
  }

  pivotValuesDrop(item: { event: CdkDragDrop<MconfigField[]> }) {
    let { event } = item;
    this.isPivotDrag = false;
    this.clearPivotSectionHeights({});
    let newColumns = [...this.pivotValueColumns];
    let [movedColumn] = newColumns.splice(event.previousIndex, 1);

    newColumns.splice(event.currentIndex, 0, movedColumn);
    this.pivotValueColumns = newColumns;

    let newChart: MconfigChart = <MconfigChart>{
      pivotValues: this.makePivotValues({ columns: newColumns })
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: true });
  }

  pivotDimensionsDrop(item: { event: CdkDragDrop<MconfigField[]> }) {
    let { event } = item;
    this.isPivotDrag = false;
    this.clearPivotSectionHeights({});
    let newRows = [...this.pivotRowColumns];
    let newColumns = [...this.pivotColumnColumns];
    let previousList = event.previousContainer.id;
    let currentList = event.container.id;

    let previousColumns =
      previousList === 'pivotRowDimensions' ? newRows : newColumns;
    let currentColumns =
      currentList === 'pivotRowDimensions' ? newRows : newColumns;
    let [movedColumn] = previousColumns.splice(event.previousIndex, 1);

    currentColumns.splice(event.currentIndex, 0, movedColumn);
    this.pivotRowColumns = newRows;
    this.pivotColumnColumns = newColumns;

    let newChart: MconfigChart = <MconfigChart>{
      pivotRows: newRows.map(x => x.id),
      pivotColumns: newColumns.map(x => x.id)
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: true });
  }

  pivotDragStart(item: { section: PivotAxis }) {
    let { section } = item;

    this.isPivotDrag = true;
    this.setPivotSectionHeight({ section: section });
  }

  pivotDragEnd(item: {}) {
    this.isPivotDrag = false;
    this.clearPivotSectionHeights({});
  }

  private setPivotSectionHeight(item: { section: PivotAxis }) {
    let { section } = item;

    this.clearPivotSectionHeights({});

    if (section === 'values' && this.pivotValuesListElement) {
      this.pivotValuesListHeight = `${this.pivotValuesListElement.nativeElement.offsetHeight}px`;
    }

    if (section === 'rows' && this.pivotRowDimensionsListElement) {
      this.pivotRowDimensionsListHeight = `${this.pivotRowDimensionsListElement.nativeElement.offsetHeight}px`;
    }

    if (section === 'columns' && this.pivotColumnDimensionsListElement) {
      this.pivotColumnDimensionsListHeight = `${this.pivotColumnDimensionsListElement.nativeElement.offsetHeight}px`;
    }
  }

  private clearPivotSectionHeights(item: {}) {
    this.pivotValuesListHeight = undefined;
    this.pivotRowDimensionsListHeight = undefined;
    this.pivotColumnDimensionsListHeight = undefined;
  }

  private makePivotValueColumns() {
    let pivotFields = (this.chart.pivotValues || []).map(x => x.field);
    let sortedColumns = pivotFields
      .map(fieldId =>
        this.numbersMeasuresAndCalculations.find(x => x.id === fieldId)
      )
      .filter(x => isDefined(x)) as MconfigField[];
    let remainingColumns = this.numbersMeasuresAndCalculations.filter(
      x => pivotFields.indexOf(x.id) < 0
    );

    return [...sortedColumns, ...remainingColumns];
  }

  private makePivotDimensionColumns(item: {
    fieldIds: string[];
    includeUnassigned: boolean;
  }) {
    let { fieldIds, includeUnassigned } = item;
    let assignedIds = [
      ...(this.chart.pivotRows || []),
      ...(this.chart.pivotColumns || [])
    ];
    let sortedColumns = fieldIds
      .map(fieldId => this.dimensions.find(x => x.id === fieldId))
      .filter(x => isDefined(x)) as MconfigField[];
    let unassignedColumns =
      includeUnassigned === true
        ? this.dimensions.filter(x => assignedIds.indexOf(x.id) < 0)
        : [];

    return [...sortedColumns, ...unassignedColumns];
  }

  private makePivotValues(item: { columns: MconfigField[] }) {
    let { columns } = item;
    let currentPivotValues = this.chart.pivotValues || [];

    return columns.map(column => {
      let currentPivotValue = currentPivotValues.find(
        x => x.field === column.id
      );
      let pivotValue: MconfigChartPivotValue = currentPivotValue || {
        field: column.id
      };

      return pivotValue;
    });
  }

  yFieldChange(item: { yField: string }): void {
    let { yField } = item;

    let newChart: MconfigChart = <MconfigChart>{
      yFields: [yField]
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  sizeFieldChange(item: { sizeField?: string }): void {
    let { sizeField } = item;

    let newChart: MconfigChart = <MconfigChart>{
      sizeField: sizeField
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  multiFieldChange(item: { multiField?: string }): void {
    let { multiField } = item;

    let newChart: MconfigChart = <MconfigChart>{
      multiField: multiField
    };

    if (UI_CHART_TYPES.nullableMultiField.indexOf(this.chart.type) < 0) {
      let newXFieldValue = this.dimensions.filter(x => x.id !== multiField)[0]
        .id;

      newChart.xField = newXFieldValue;
    }

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  toggleFormat() {
    let newChart: MconfigChart = <MconfigChart>{
      format: !this.chart.format
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  pivotThemeChange(item: { pivotTheme: string }): void {
    let { pivotTheme } = item;

    let newChart: MconfigChart = <MconfigChart>{
      pivotTheme: pivotTheme
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  editPivotWidth(item: {
    field: 'firstColumnWidth' | 'valueColumnsWidth';
  }): void {
    let { field } = item;

    if (this.canAccessModel === false) {
      return;
    }

    let chart: MconfigChart = this.chart;

    let defaultWidth: number =
      field === 'firstColumnWidth'
        ? this.defaultPivotFirstColumnWidth
        : this.defaultPivotColumnsWidth;

    let width: number = chart[field] || defaultWidth;

    this.myDialogService
      .showEditChartValue({
        field: { kind: field, value: width }
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        if (
          isUndefined(result) ||
          result.kind !== field ||
          this.chart !== chart
        ) {
          return;
        }

        if (result.value !== width) {
          let newChart: MconfigChart = <MconfigChart>{};

          newChart[field] = result.value;

          this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
        }
      });
  }

  chartToggleSeries(eventToggleSeries: EventChartToggleSeries) {
    let { seriesDataField, seriesDataRowId } = eventToggleSeries;

    let id = isDefined(seriesDataField) ? seriesDataField : seriesDataRowId;

    if (this.seriesToggleExpandList.indexOf(id) > -1) {
      this.seriesToggleExpandList = this.seriesToggleExpandList.filter(
        x => x !== id
      );
    } else {
      this.seriesToggleExpandList = [...this.seriesToggleExpandList, id];
    }
  }

  chartSeriesElementUpdate(eventSeriesUpdate: EventChartSeriesElementUpdate) {
    let newChart: MconfigChart = <MconfigChart>{
      series: this.chart.series.map(s => {
        let newSeriesElement =
          (this.isReport === true &&
            eventSeriesUpdate.seriesDataRowId === s.dataRowId) ||
          (this.isReport === false &&
            eventSeriesUpdate.seriesDataField === s.dataField)
            ? Object.assign({}, s, eventSeriesUpdate.seriesPart)
            : s;

        return newSeriesElement;
      })
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  toggleChartOptions(): void {
    this.chartOptionsIsExpanded = !this.chartOptionsIsExpanded;

    if (this.chartOptionsIsExpanded) {
      this.xAxisIsExpanded = false;
      this.seriesToggleExpandList = [];
      this.yAxisToggleExpandList = [];
    }
  }

  toggleXAxis() {
    this.xAxisIsExpanded = !this.xAxisIsExpanded;
  }

  toggleXAxisScale() {
    let newChart: MconfigChart = <MconfigChart>{
      xAxis: {
        scale: !this.chart.xAxis.scale
      }
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  toggleYAxis() {
    this.yAxisIsExpanded = !this.yAxisIsExpanded;
  }

  addYAxis() {
    this.yAxisIsExpanded = true;

    let newYAxis = makeCopy(DEFAULT_CHART_Y_AXIS);

    let newChart: MconfigChart = <MconfigChart>{
      yAxis: [...this.chart.yAxis, newYAxis]
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  chartToggleYAxisElement(event: EventChartToggleYAxisElement) {
    let { yAxisIndex } = event;

    if (this.yAxisToggleExpandList.indexOf(yAxisIndex) > -1) {
      this.yAxisToggleExpandList = this.yAxisToggleExpandList.filter(
        x => x !== yAxisIndex
      );
    } else {
      this.yAxisToggleExpandList = [...this.yAxisToggleExpandList, yAxisIndex];
    }
  }

  chartDeleteYAxisElement(event: EventChartDeleteYAxisElement) {
    let { yAxisIndex } = event;

    let newChart: MconfigChart = <MconfigChart>{
      yAxis: this.chart.yAxis.filter((x, i) => i !== yAxisIndex)
    };

    this.yAxisToggleExpandList = [];

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }

  chartYAxisElementUpdate(event: EventChartYAxisElementUpdate) {
    let newChart: MconfigChart = <MconfigChart>{
      yAxis: this.chart.yAxis.map((y, i) => {
        let newYAxisElement =
          event.yAxisIndex === i ? Object.assign({}, y, event.yAxisPart) : y;

        return newYAxisElement;
      })
    };

    this.chartEditorUpdateChart({ chartPart: newChart, isCheck: false });
  }
}
