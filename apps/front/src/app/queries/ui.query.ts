import { Injectable } from '@angular/core';
import { createStore, select, withProps } from '@ngneat/elf';
import { GridApi, IRowNode } from 'ag-grid-community';
import type { Observable } from 'rxjs';
import {
  DEFAULT_METRICS_COLUMN_NAME_WIDTH,
  DEFAULT_METRICS_TIME_COLUMNS_NARROW_WIDTH,
  DEFAULT_METRICS_TIME_COLUMNS_WIDE_WIDTH
} from '#common/constants/top-front';
import type { ProjectChartLink } from '#common/types/backend/parts/project-chart-link';
import type { ProjectDashboardLink } from '#common/types/backend/parts/project-dashboard-link';
import type { ProjectExplorerSessionLink } from '#common/types/backend/parts/project-explorer-session-link';
import type { ProjectModelLink } from '#common/types/backend/parts/project-model-link';
import type { ProjectReportLink } from '#common/types/backend/parts/project-report-link';
import type { ProjectSelectedGivenLink } from '#common/types/backend/parts/project-selected-given-link';
import type { ModelTreeLevel } from '#common/types/backend/parts/ui/model-tree-level';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { Column } from '#common/types/blockml/parts/report/column';
import type { BuilderLeft } from '#common/types/front/builder/builder-left';
import type { BuilderRight } from '#common/types/front/builder/builder-right';
import type { ChartPointsData } from '#common/types/front/chart/chart-points-data';
import type { DataRow } from '#common/types/front/report/row/data-row';
import type { TimeSpec } from '#common/types/shared/time/timespec';
import { BaseQuery } from './base.query';

export type RepChartData = {
  rows: DataRow[];
  columns: Column[];
  firstDataTimeColumnIndex: number;
  lastDataTimeColumnIndex: number;
};

export class UiState {
  isHighlighterReady: boolean;
  gridApi: GridApi<DataRow>;
  gridData: DataRow[];
  repChartData: RepChartData;
  chartPointsData: ChartPointsData;
  reportSelectedNodes: IRowNode<DataRow>[];
  metricsLoadedTs: number;
  showSchema: boolean;
  searchSchemaWord: string;
  searchMetricsWord: string;
  builderLeft: BuilderLeft;
  builderRight: BuilderRight;
  needSave: boolean;
  showTileParameters: boolean;
  showDashboardsLeftPanel: boolean;
  showMetricsChart: boolean;
  showMiniCharts: boolean;
  isAutoRun: boolean;
  showHours: boolean;
  showMetricsParameters: boolean;
  showMetricsModelName: boolean;
  showMetricsTimeFieldName: boolean;
  metricsColumnNameWidth: number;
  metricsTimeColumnsNarrowWidth: number;
  metricsTimeColumnsWideWidth: number;
  secondFileNodeId: string;
  sessionShowEvents: boolean;
  sessionToggleAllEvents: number;
  sessionAllEventsExpanded: boolean;
  isNavigatingSession: boolean;
  showContent: boolean;
  showSessionInput: boolean;
  //
  modelTreeLevels: ModelTreeLevel;
  timezone: string;
  timeSpec: TimeSpec;
  timeRangeFraction: Fraction;
  projectModelLinks: ProjectModelLink[];
  projectChartLinks: ProjectChartLink[];
  projectDashboardLinks: ProjectDashboardLink[];
  projectExplorerSessionLinks: ProjectExplorerSessionLink[];
  projectReportLinks: ProjectReportLink[];
  projectSelectedGivenLinks: ProjectSelectedGivenLink[];
  chartsByModel: boolean;
  isSideMenu: boolean;
  isQueryInfoOpen: boolean;
  permissionsAutoAcceptSessionIds: string[];
  isOptimisticLoading: boolean;
  newSessionPermissionsAutoAccept: boolean;
  newSessionExplorerModelExtraId: string;
  newSessionExplorerVariant: string;
  newSessionEditorModelExtraId: string;
  newSessionEditorVariant: string;
}

let uiState: UiState = {
  isHighlighterReady: false,
  gridApi: undefined,
  gridData: [],
  repChartData: {
    rows: [],
    columns: [],
    firstDataTimeColumnIndex: -1,
    lastDataTimeColumnIndex: -1
  },
  chartPointsData: {
    dataPoints: undefined,
    newQueriesLength: undefined,
    runningQueriesLength: undefined
  },
  reportSelectedNodes: [],
  metricsLoadedTs: 0,
  showSchema: false,
  searchSchemaWord: undefined,
  searchMetricsWord: undefined,
  builderLeft: 'Tree',
  builderRight: 'Validation',
  needSave: false,
  showTileParameters: false,
  showDashboardsLeftPanel: true,
  showMetricsChart: true,
  showMiniCharts: true,
  isAutoRun: true,
  showHours: false,
  showMetricsParameters: false,
  showMetricsModelName: false,
  showMetricsTimeFieldName: false,
  metricsColumnNameWidth: DEFAULT_METRICS_COLUMN_NAME_WIDTH,
  metricsTimeColumnsNarrowWidth: DEFAULT_METRICS_TIME_COLUMNS_NARROW_WIDTH,
  metricsTimeColumnsWideWidth: DEFAULT_METRICS_TIME_COLUMNS_WIDE_WIDTH,
  secondFileNodeId: undefined,
  sessionShowEvents: false,
  sessionToggleAllEvents: 0,
  sessionAllEventsExpanded: false,
  isNavigatingSession: false,
  showContent: true,
  showSessionInput: true,
  isOptimisticLoading: false,
  //
  modelTreeLevels: undefined,
  timezone: undefined,
  timeSpec: undefined,
  timeRangeFraction: undefined,
  projectModelLinks: [],
  projectChartLinks: [],
  projectDashboardLinks: [],
  projectExplorerSessionLinks: [],
  projectReportLinks: [],
  projectSelectedGivenLinks: [],
  chartsByModel: false,
  isSideMenu: true,
  isQueryInfoOpen: false,
  permissionsAutoAcceptSessionIds: [],
  newSessionPermissionsAutoAccept: true,
  newSessionExplorerModelExtraId: undefined,
  newSessionExplorerVariant: undefined,
  newSessionEditorModelExtraId: undefined,
  newSessionEditorVariant: undefined
};

@Injectable({ providedIn: 'root' })
export class UiQuery extends BaseQuery<UiState> {
  needSave$ = this.store.pipe(select(state => state.needSave));

  timeColumnsNarrowWidth$ = this.store.pipe(
    select(state => state.metricsTimeColumnsNarrowWidth)
  );
  timeColumnsWideWidth$ = this.store.pipe(
    select(state => state.metricsTimeColumnsWideWidth)
  );

  builderLeft$ = this.store.pipe(select(state => state.builderLeft));

  builderRight$ = this.store.pipe(select(state => state.builderRight));

  showTileParameters$ = this.store.pipe(
    select(state => state.showTileParameters)
  );

  showDashboardsLeftPanel$ = this.store.pipe(
    select(state => state.showDashboardsLeftPanel)
  );

  showMiniCharts$ = this.store.pipe(select(state => state.showMiniCharts));

  showHours$ = this.store.pipe(select(state => state.showHours));

  isAutoRun$ = this.store.pipe(select(state => state.isAutoRun));

  showSchema$ = this.store.pipe(select(state => state.showSchema));

  projectModelLinks$ = this.store.pipe(
    select(state => state.projectModelLinks)
  );

  projectChartLinks$ = this.store.pipe(
    select(state => state.projectChartLinks)
  );

  projectDashboardLinks$ = this.store.pipe(
    select(state => state.projectDashboardLinks)
  );

  projectExplorerSessionLinks$ = this.store.pipe(
    select(state => state.projectExplorerSessionLinks)
  );

  projectReportLinks$ = this.store.pipe(
    select(state => state.projectReportLinks)
  );

  projectSelectedGivenLinks$ = this.store.pipe(
    select(state => state.projectSelectedGivenLinks)
  );

  chartsByModel$ = this.store.pipe(select(state => state.chartsByModel));

  isSideMenu$: Observable<boolean> = this.store.pipe(
    select((state: UiState) => state.isSideMenu)
  );

  isQueryInfoOpen$: Observable<boolean> = this.store.pipe(
    select((state: UiState) => state.isQueryInfoOpen)
  );

  showMetricsModelName$ = this.store.pipe(
    select(state => state.showMetricsModelName)
  );

  showMetricsTimeFieldName$ = this.store.pipe(
    select(state => state.showMetricsTimeFieldName)
  );

  showMetricsParameters$ = this.store.pipe(
    select(state => state.showMetricsParameters)
  );

  reportSelectedNodes$ = this.store.pipe(
    select(state => state.reportSelectedNodes)
  );

  repChartData$ = this.store.pipe(select(state => state.repChartData));

  showMetricsChart$ = this.store.pipe(select(state => state.showMetricsChart));

  modelTreeLevels$ = this.store.pipe(select(state => state.modelTreeLevels));

  searchSchemaWord$ = this.store.pipe(select(state => state.searchSchemaWord));

  searchMetricsWord$ = this.store.pipe(
    select(state => state.searchMetricsWord)
  );

  secondFileNodeId$ = this.store.pipe(select(state => state.secondFileNodeId));

  sessionShowEvents$ = this.store.pipe(
    select(state => state.sessionShowEvents)
  );

  sessionToggleAllEvents$ = this.store.pipe(
    select(state => state.sessionToggleAllEvents)
  );

  sessionAllEventsExpanded$ = this.store.pipe(
    select(state => state.sessionAllEventsExpanded)
  );

  isNavigatingSession$ = this.store.pipe(
    select(state => state.isNavigatingSession)
  );

  showContent$ = this.store.pipe(select(state => state.showContent));

  showSessionInput$ = this.store.pipe(select(state => state.showSessionInput));

  permissionsAutoAcceptSessionIds$ = this.store.pipe(
    select(state => state.permissionsAutoAcceptSessionIds)
  );

  isOptimisticLoading$ = this.store.pipe(
    select(state => state.isOptimisticLoading)
  );

  newSessionPermissionsAutoAccept$ = this.store.pipe(
    select(state => state.newSessionPermissionsAutoAccept)
  );

  newSessionExplorerModelExtraId$ = this.store.pipe(
    select(state => state.newSessionExplorerModelExtraId)
  );

  newSessionExplorerVariant$ = this.store.pipe(
    select(state => state.newSessionExplorerVariant)
  );

  newSessionEditorModelExtraId$ = this.store.pipe(
    select(state => state.newSessionEditorModelExtraId)
  );

  newSessionEditorVariant$ = this.store.pipe(
    select(state => state.newSessionEditorVariant)
  );

  constructor() {
    super(createStore({ name: 'ui' }, withProps<UiState>(uiState)));
  }
}
