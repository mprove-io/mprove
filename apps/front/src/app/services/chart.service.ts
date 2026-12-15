import { Injectable } from '@angular/core';
import { take, tap } from 'rxjs/operators';
import { EMPTY_CHART_ID } from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { setChartFields } from '#common/functions/set-chart-fields/set-chart-fields';
import { setChartTitleOnSelectChange } from '#common/functions/set-chart-title-on-select-change/set-chart-title-on-select-change';
import { sortChartFieldsOnSelectChange } from '#common/functions/sort-chart-fields-on-select-change/sort-chart-fields-on-select-change';
import { sortFieldsOnSelectChange } from '#common/functions/sort-fields-on-select-change/sort-fields-on-select-change';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { QueryOperation } from '#common/types/backend/parts/query-operation/query-operation';
import type { ToBackendCreateDraftChartOutput } from '#common/types/backend/routes/charts/create-draft-chart/create-draft-chart-output';
import type { ToBackendCreateDraftChartRequest } from '#common/types/backend/routes/charts/create-draft-chart/create-draft-chart-request';
import type { ToBackendDeleteDraftChartsOutput } from '#common/types/backend/routes/charts/delete-draft-charts/delete-draft-charts-output';
import type { ToBackendDeleteDraftChartsRequest } from '#common/types/backend/routes/charts/delete-draft-charts/delete-draft-charts-request';
import type { ToBackendEditDraftChartOutput } from '#common/types/backend/routes/charts/edit-draft-chart/edit-draft-chart-output';
import type { ToBackendEditDraftChartRequest } from '#common/types/backend/routes/charts/edit-draft-chart/edit-draft-chart-request';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import { ChartQuery } from '../queries/chart.query';
import { ChartsQuery } from '../queries/charts.query';
import { ModelQuery } from '../queries/model.query';
import { NavQuery, NavState } from '../queries/nav.query';
import { ApiService } from './api.service';
import { MconfigService } from './mconfig.service';
import { NavigateService } from './navigate.service';
import { SpinnerService } from './spinner.service';

@Injectable({ providedIn: 'root' })
export class ChartService {
  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
    })
  );

  constructor(
    private spinnerService: SpinnerService,
    private apiService: ApiService,
    private mconfigService: MconfigService,
    private navigateService: NavigateService,
    private navQuery: NavQuery,
    private chartsQuery: ChartsQuery,
    private chartQuery: ChartQuery,
    private modelQuery: ModelQuery
  ) {
    this.nav$.subscribe();
  }

  toggleField(item: {
    mconfig: MconfigX;
    fields: ModelField[];
    fieldId: string;
    isSelected: boolean;
    isDraft: boolean;
    chartId: string;
  }): void {
    let { mconfig, fields, fieldId, isSelected, isDraft, chartId } = item;

    let queryOperation: QueryOperation;

    if (mconfig.modelType === 'Malloy') {
      let { queryOperationType, sortFieldId, desc } = sortFieldsOnSelectChange({
        mconfig: mconfig,
        selectFieldId: fieldId,
        modelFields: fields,
        mconfigFields: mconfig.fields
      });

      queryOperation = {
        type: queryOperationType,
        fieldId: fieldId,
        sortFieldId: sortFieldId,
        desc: desc,
        timezone: mconfig.timezone
      };
    } else {
      if (isSelected) {
        mconfig = this.mconfigService.removeField({
          newMconfig: mconfig,
          fieldId: fieldId
        });
      } else {
        mconfig.select = [...mconfig.select, fieldId];
      }

      mconfig = setChartTitleOnSelectChange({
        mconfig: mconfig,
        fields: fields
      });

      mconfig = setChartFields({
        mconfig: mconfig,
        fields: fields
      });

      mconfig = sortChartFieldsOnSelectChange({
        mconfig: mconfig,
        fields: fields
      });
    }

    this.editChart({
      mconfig: mconfig,
      isDraft: isDraft,
      chartId: chartId,
      queryOperation: queryOperation
    });
  }

  editChart(item: {
    isKeepQueryId?: boolean;
    mconfig: MconfigX;
    isDraft: boolean;
    chartId: string;
    cellMetricsStartDateMs?: number;
    cellMetricsEndDateMs?: number;
    queryOperation?: QueryOperation;
  }) {
    let {
      isKeepQueryId,
      mconfig,
      isDraft,
      chartId,
      cellMetricsStartDateMs,
      cellMetricsEndDateMs,
      queryOperation
    } = item;

    if (isDraft === true) {
      this.editDraftChart({
        mconfig: mconfig,
        chartId: chartId,
        queryOperation: queryOperation
      });
    } else {
      this.navCreateDraftChart({
        mconfig: mconfig,
        isKeepQueryId: isKeepQueryId,
        cellMetricsStartDateMs: cellMetricsStartDateMs,
        cellMetricsEndDateMs: cellMetricsEndDateMs,
        queryOperation: queryOperation
      });
    }
  }

  navCreateDraftChart(item: {
    mconfig: MconfigX;
    isKeepQueryId: boolean;
    cellMetricsStartDateMs: number;
    cellMetricsEndDateMs: number;
    queryOperation: QueryOperation;
  }) {
    let {
      mconfig,
      isKeepQueryId,
      cellMetricsStartDateMs,
      cellMetricsEndDateMs,
      queryOperation
    } = item;

    let payload: ToBackendCreateDraftChartRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId,
      mconfig: mconfig,
      isKeepQueryId: isKeepQueryId,
      cellMetricsStartDateMs: cellMetricsStartDateMs,
      cellMetricsEndDateMs: cellMetricsEndDateMs,
      queryOperation: queryOperation
    };

    this.apiService
      .req({
        route: 'api/ToBackendCreateDraftChart',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendCreateDraftChartOutput = resp.output;

          let chart = output.chart;

          let chartsState = this.chartsQuery.getValue();

          this.chartsQuery.update({
            chartUnitDrafts: output.chartUnitDrafts,
            chartSpaceNodes: chartsState.chartSpaceNodes
          });

          this.navigateService.navigateToChart({
            modelId: chart.modelId,
            chartId: chart.chartId
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  editDraftChart(item: {
    chartId: string;
    mconfig: MconfigX;
    queryOperation: QueryOperation;
  }) {
    let { chartId, mconfig, queryOperation } = item;

    let payload: ToBackendEditDraftChartRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId,
      chartId: chartId,
      mconfig: mconfig,
      queryOperation: queryOperation
    };

    this.apiService
      .req({
        route: 'api/ToBackendEditDraftChart',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendEditDraftChartOutput = resp.output;

          let chart = output.chart;

          let chartsState = this.chartsQuery.getValue();

          this.chartQuery.update(chart);

          this.chartsQuery.update({
            chartUnitDrafts: output.chartUnitDrafts,
            chartSpaceNodes: chartsState.chartSpaceNodes
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  deleteDraftCharts(item: { chartIds: string[] }) {
    let { chartIds } = item;

    let payload: ToBackendDeleteDraftChartsRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId,
      chartIds: chartIds
    };

    this.apiService
      .req({
        route: 'api/ToBackendDeleteDraftCharts',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendDeleteDraftChartsOutput = resp.output;

          let chartsState = this.chartsQuery.getValue();

          this.chartsQuery.update({
            chartUnitDrafts: output.chartUnitDrafts,
            chartSpaceNodes: chartsState.chartSpaceNodes
          });

          let chart = this.chartQuery.getValue();

          if (chartIds.indexOf(chart.chartId) > -1) {
            let model = this.modelQuery.getValue();

            if (isDefined(model.modelId)) {
              this.navigateService.navigateToChart({
                modelId: model.modelId,
                chartId: EMPTY_CHART_ID
              });
            } else {
              this.navigateService.navigateToModels();
            }
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }
}
