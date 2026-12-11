import {
  ChangeDetectorRef,
  Component,
  Input,
  type OnChanges,
  type OnDestroy,
  type OnInit,
  type QueryList,
  type SimpleChanges,
  ViewChildren
} from '@angular/core';
import { EMPTY, interval, type Subscription } from 'rxjs';
import { exhaustMap, tap } from 'rxjs/operators';

import { EMPTY_CHART_ID } from '#common/constants/top';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { makeId } from '#common/functions/make-id/make-id';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { TileX } from '#common/types/backend/parts/tile/tile-x';
import type { ToBackendGetQueryOutput } from '#common/types/backend/routes/queries/get-query/get-query-output';
import type { ToBackendGetQueryRequest } from '#common/types/backend/routes/queries/get-query/get-query-request';
import type { ToBackendRunQueriesOutput } from '#common/types/backend/routes/queries/run-queries/run-queries-output';
import type { ToBackendRunQueriesRequest } from '#common/types/backend/routes/queries/run-queries/run-queries-request';
import type { Query } from '#common/types/blockml/parts/query/query';
import { getSelectValid } from '#front/app/functions/get-select-valid';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import { ApiService } from '#front/app/services/api.service';
import { ChartService } from '#front/app/services/chart.service';
import { DataService, type QDataRow } from '#front/app/services/data.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import type { ChartViewComponent } from '../../shared/chart-view/chart-view.component';

@Component({
  standalone: false,
  selector: 'm-explorer-chart',
  templateUrl: './explorer-chart.component.html'
})
export class ExplorerChartComponent implements OnInit, OnChanges, OnDestroy {
  @ViewChildren('chartView') chartViewComponents: QueryList<ChartViewComponent>;

  @Input()
  tile: TileX;

  @Input()
  title: string;

  @Input()
  chartId: string;

  @Input()
  mconfig: MconfigX;

  @Input()
  query: Query;

  qData: QDataRow[];

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
    })
  );

  isSelectValid = false;

  isFormat = true;

  isData = true;

  isGivens = false;

  checkRunning$: Subscription;

  constructor(
    private apiService: ApiService,
    private navQuery: NavQuery,
    private chartService: ChartService,
    private dataService: DataService,
    private cd: ChangeDetectorRef,
    private myDialogService: MyDialogService,
    private navigateService: NavigateService
  ) {}

  ngOnInit() {
    this.updateChartData();

    this.cd.detectChanges();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.mconfig) {
      this.isData =
        this.mconfig?.chart.type !== 'table' &&
        this.mconfig?.chart.type !== 'pivot_table';
    }

    if (changes.query || changes.mconfig) {
      this.updateChartData();
    }
  }

  ngOnDestroy() {
    this.stopCheckRunning();
  }

  updateChartView() {
    this.chartViewComponents.forEach(x => {
      x.chartViewUpdateChart();
    });
  }

  showChart() {
    this.myDialogService.showChart({
      apiService: this.apiService,
      mconfig: this.mconfig,
      query: this.query,
      qData: this.qData,
      canAccessModel: this.tile.hasAccessToModel,
      showNav: true,
      isSelectValid: this.isSelectValid,
      listen: this.tile.listen,
      isToDuplicateQuery: true
    });
  }

  async goToModel(item: { modelId: string }): Promise<void> {
    let { modelId } = item;

    await this.navigateService.navigateToChart({
      modelId: modelId,
      chartId: EMPTY_CHART_ID
    });
  }

  stopClick(item: { event?: MouseEvent }) {
    item.event?.stopPropagation();
  }

  toggleFormat() {
    this.isFormat = !this.isFormat;
  }

  toggleData() {
    this.isData = !this.isData;
  }

  toggleGivens() {
    this.isGivens = !this.isGivens;
  }

  get appliedGivensJson() {
    let appliedGivens = this.mconfig?.appliedGivens ?? {};

    return JSON.stringify(appliedGivens, null, 2);
  }

  run() {
    this.stopCheckRunning();

    let nav = this.navQuery.getValue();

    let payload: ToBackendRunQueriesRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId,
      mconfigIds: [this.mconfig.mconfigId]
    };

    this.apiService
      .req({
        route: 'api/ToBackendRunQueries',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendRunQueriesOutput = resp.output;

          let runningQuery = output.runningQueries[0];

          this.query = Object.assign(runningQuery, {
            sql: this.query.sql,
            data: this.query.data
          });

          this.updateChartData();
          this.startCheckRunning();
          this.cd.detectChanges();
        })
      )
      .subscribe();
  }

  startCheckRunning() {
    this.stopCheckRunning();

    this.checkRunning$ = interval(3000)
      .pipe(
        exhaustMap(() => {
          if (this.query?.status === 'Running') {
            let nav = this.navQuery.getValue();

            let payload: ToBackendGetQueryRequest['input'] = {
              projectId: nav.projectId,
              branchId: nav.branchId,
              envId: nav.envId,
              repoId: nav.repoId,
              mconfigId: this.mconfig.mconfigId,
              queryId: this.query.queryId
            };

            return this.apiService.req({
              route: 'api/ToBackendGetQuery',
              payload: payload
            });
          }

          return EMPTY;
        }),
        tap(resp => {
          if (resp.type !== 'Success') {
            this.stopCheckRunning();

            return;
          }

          if (resp.type === 'Success') {
            let output: ToBackendGetQueryOutput = resp.output;

            this.query = output.query;
            this.updateChartData();

            if (this.query.status !== 'Running') {
              this.stopCheckRunning();
            }

            this.cd.detectChanges();
          }
        })
      )
      .subscribe();
  }

  stopCheckRunning() {
    this.checkRunning$?.unsubscribe();
  }

  explore(item: { event?: MouseEvent }) {
    item.event?.stopPropagation();

    let newMconfigId = makeId();

    let mconfigCopy = makeCopy(this.mconfig);

    let newMconfig = Object.assign(mconfigCopy, <MconfigX>{
      mconfigId: newMconfigId,
      queryId: this.query.queryId,
      serverTs: 1
    });

    if (newMconfig.modelType === 'Malloy') {
      this.chartService.editChart({
        isKeepQueryId: true,
        isDraft: false,
        chartId: undefined,
        mconfig: newMconfig,
        queryOperation: {
          type: 'Get',
          timezone: newMconfig.timezone
        }
      });
    } else {
      this.chartService.editChart({
        isKeepQueryId: true,
        isDraft: false,
        chartId: undefined,
        mconfig: newMconfig
      });
    }
  }

  private updateChartData() {
    this.qData =
      this.mconfig.queryId === this.query.queryId
        ? this.dataService.makeQData({
            query: this.query,
            mconfig: this.mconfig
          })
        : [];

    let checkSelectResult = getSelectValid({
      chart: this.mconfig.chart,
      mconfigFields: this.mconfig.fields,
      isStoreModel: this.mconfig.modelType === 'Store'
    });

    this.isSelectValid = checkSelectResult.isSelectValid;
  }
}
