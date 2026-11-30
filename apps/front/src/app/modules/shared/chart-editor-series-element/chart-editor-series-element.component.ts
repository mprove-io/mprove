import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output
} from '@angular/core';

import { UI_CHART_TYPES } from '#common/constants/ui-chart-types';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ChartType } from '#common/types/blockml/parts/chart/chart-type';
import type { MconfigChartSeries } from '#common/types/blockml/parts/mconfig/mconfig-chart-series';
import type { ChartSeriesWithField } from '#common/types/front/chart/chart-series-with-field';
import type { EventChartSeriesElementUpdate } from '#common/types/front/chart/events/event-chart-series-element-update';
import type { EventChartToggleSeries } from '#common/types/front/chart/events/event-chart-toggle-series';
import type { ChartTypeItem } from '../../models/models.component';
import type { SearchablePickerOption } from '../searchable-picker/searchable-picker.component';

@Component({
  standalone: false,
  selector: 'm-chart-editor-series-element',
  templateUrl: './chart-editor-series-element.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChartEditorSeriesElementComponent implements OnChanges {
  readonly stackableChartTypes: ChartType[] = UI_CHART_TYPES.seriesType;
  readonly cartesianChartTypes: ChartType[] = UI_CHART_TYPES.seriesYAxisIndex;

  @Input()
  seriesElement: ChartSeriesWithField;

  @Input()
  isReport: boolean;

  @Input()
  isExpanded: boolean;

  @Input()
  yAxisIndexList: number[];

  @Output() chartSeriesElementUpdate =
    new EventEmitter<EventChartSeriesElementUpdate>();

  @Output() chartToggleSeries = new EventEmitter<EventChartToggleSeries>();

  seriesTypesList: ChartTypeItem[] = [
    {
      label: 'Line',
      value: 'line',
      iconPath: 'assets/charts/line.svg'
    },
    {
      label: 'Bar',
      value: 'bar',
      iconPath: 'assets/charts/bar_vertical.svg'
    }
  ];

  yAxisOptions: SearchablePickerOption[] = [];

  ngOnChanges(): void {
    this.yAxisOptions = this.yAxisIndexList.map(index => ({
      value: String(index),
      label: index === 0 ? 'Left' : 'Right'
    }));
  }

  seriesTypeChange(item: { value: string }): void {
    let { value } = item;

    let seriesType: ChartType = this.seriesTypesList.find(
      option => option.value === value
    )?.value;

    if (isUndefined(seriesType)) {
      return;
    }

    let newSeriesPart: MconfigChartSeries = {
      type: seriesType
    };

    this.emitChartSeriesElementUpdate({
      seriesDataRowId: this.seriesElement.dataRowId,
      seriesDataField: this.seriesElement.dataField,
      seriesPart: newSeriesPart
    });
  }

  yAxisIndexChange(item: { value: string }): void {
    let { value } = item;

    let yAxisIndex: number = this.yAxisIndexList.find(
      index => String(index) === value
    );

    if (isUndefined(yAxisIndex)) {
      return;
    }

    let newSeriesPart: MconfigChartSeries = {
      yAxisIndex: yAxisIndex
    };

    this.emitChartSeriesElementUpdate({
      seriesDataRowId: this.seriesElement.dataRowId,
      seriesDataField: this.seriesElement.dataField,
      seriesPart: newSeriesPart
    });
  }

  emitChartToggleSeries(item: { dataRowId?: string; dataField?: string }) {
    let { dataRowId, dataField } = item;

    let event: EventChartToggleSeries = {
      seriesDataRowId: dataRowId,
      seriesDataField: dataField
    };

    this.chartToggleSeries.emit(event);
  }

  emitChartSeriesElementUpdate(item: {
    seriesDataRowId: string;
    seriesDataField: string;
    seriesPart: MconfigChartSeries;
  }) {
    let { seriesDataRowId, seriesDataField, seriesPart } = item;

    let event: EventChartSeriesElementUpdate = {
      seriesDataRowId: seriesDataRowId,
      seriesDataField: seriesDataField,
      seriesPart: seriesPart
    };

    this.chartSeriesElementUpdate.emit(event);
  }
}
