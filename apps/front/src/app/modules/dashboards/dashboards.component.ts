import { TreeComponent, TreeNode } from '@ali-hm/angular-tree-component';
import { Location } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  signal,
  ViewChild,
  type WritableSignal
} from '@angular/core';
import { FormBuilder, type FormControl, type FormGroup } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { finalize, interval, of, Subscription } from 'rxjs';
import { concatMap, filter, take, tap } from 'rxjs/operators';
import { DASHBOARDS_PAGE_TITLE } from '#common/constants/page-titles';
import {
  PATH_DASHBOARD,
  PATH_DASHBOARDS,
  PATH_DASHBOARDS_LIST,
  RESTRICTED_USER_ALIAS
} from '#common/constants/top';

import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeSpaceUnits } from '#common/functions/make-space-units/make-space-units';
import type { DashboardUnit } from '#common/types/backend/parts/dashboard/dashboard-unit';
import type { DashboardX } from '#common/types/backend/parts/dashboard/dashboard-x';
import type { Member } from '#common/types/backend/parts/member';
import type { SpaceNode } from '#common/types/backend/parts/space-node';
import type { SpaceNodeX } from '#common/types/backend/parts/space-node-x';
import type { SpaceUnit } from '#common/types/backend/parts/space-unit';
import type { ToBackendSetFavoriteRequest } from '#common/types/backend/routes/favorites/set-favorite/set-favorite-request';
import type { ToBackendGetModelsOutput } from '#common/types/backend/routes/models/get-models/get-models-output';
import type { ToBackendGetModelsRequest } from '#common/types/backend/routes/models/get-models/get-models-request';
import type { ToBackendGetQueriesOutput } from '#common/types/backend/routes/queries/get-queries/get-queries-output';
import type { ToBackendGetQueriesRequest } from '#common/types/backend/routes/queries/get-queries/get-queries-request';
import type { ToBackendRunQueriesOutput } from '#common/types/backend/routes/queries/run-queries/run-queries-output';
import type { ToBackendRunQueriesRequest } from '#common/types/backend/routes/queries/run-queries/run-queries-request';
import type { Query } from '#common/types/blockml/parts/query/query';
import { makeTrackChangeId } from '#front/app/functions/make-track-change-id';
import { spaceUnitToDashboardUnit } from '#front/app/functions/space/space-unit-to-dashboard-unit';
import type { SearchNode } from '#front/app/modules/shared/catalog-search/search-node';
import { getListenerModels } from '#front/app/modules/shared/listeners-table/get-listener-models';
import { QueryAction } from '#front/app/modules/shared/query-action/query-action';
import { DashboardQuery } from '#front/app/queries/dashboard.query';
import { DashboardUnitsQuery } from '#front/app/queries/dashboard-units.query';
import { DashboardUnitsFilteredQuery } from '#front/app/queries/dashboard-units-filtered.query';
import { MemberQuery } from '#front/app/queries/member.query';
import { ModelsQuery } from '#front/app/queries/models.query';
import { NavQuery, NavState } from '#front/app/queries/nav.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UserQuery } from '#front/app/queries/user.query';
import { StructDashboardResolver } from '#front/app/resolvers/struct-dashboard.resolver';
import { ApiService } from '#front/app/services/api.service';
import { DashboardService } from '#front/app/services/dashboard.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpaceUiService } from '#front/app/services/space-ui.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { UiService } from '#front/app/services/ui.service';
import { UnitsUiService } from '#front/app/services/units-ui.service';

@Component({
  standalone: false,
  selector: 'm-dashboards',
  templateUrl: './dashboards.component.html'
})
export class DashboardsComponent implements OnInit, OnDestroy {
  @ViewChild('leftDashboardsContainer') leftDashboardsContainer!: ElementRef;

  @ViewChild('dashboardsTree') dashboardsTree: TreeComponent;

  isInitialScrollCompleted = false;

  restrictedUserAlias = RESTRICTED_USER_ALIAS;

  pageTitle = DASHBOARDS_PAGE_TITLE;

  readonly isAddTileLoading: WritableSignal<boolean> = signal(false);

  private addTileSubscription?: Subscription;

  private editListenersSubscription?: Subscription;

  readonly isEditListenersLoading: WritableSignal<boolean> = signal(false);

  pathDashboardsList = PATH_DASHBOARDS_LIST;
  pathDashboards = PATH_DASHBOARDS;

  showDashboardsLeftPanel = true;
  showDashboardsLeftPanel$ = this.uiQuery.showDashboardsLeftPanel$.pipe(
    tap(x => {
      this.showDashboardsLeftPanel = x;
    })
  );

  timezoneForm: FormGroup<{
    timezone: FormControl<string>;
  }> = this.fb.group({
    timezone: this.fb.control<string>(undefined)
  });

  struct$ = this.structQuery.select().pipe(
    tap(x => {
      if (x.mproveConfig.allowTimezones === false) {
        this.timezoneForm.controls['timezone'].disable();
      } else {
        this.timezoneForm.controls['timezone'].enable();
      }
    })
  );

  isExplorer = false;
  isExplorer$ = this.memberQuery.isExplorer$.pipe(
    tap(x => {
      this.isExplorer = x;
      this.cd.detectChanges();
    })
  );

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
      this.cd.detectChanges();
    })
  );

  member: Member;
  member$ = this.memberQuery.select().pipe(
    tap(x => {
      this.member = x;
      this.cd.detectChanges();
    })
  );

  filteredDraftsLength: number;

  dashboardUnits: DashboardUnit[];

  get dashboardOptionsUnit(): DashboardUnit {
    if (this.dashboard?.draft !== false) {
      return undefined;
    }

    let dashboardOptionsUnit: DashboardUnit = this.dashboardUnits?.find(
      dashboard =>
        dashboard.dashboardId === this.dashboard.dashboardId &&
        dashboard.draft === false
    );

    return dashboardOptionsUnit;
  }

  dashboardUnitsFilteredByWord: DashboardUnit[];
  dashboardUnitsFiltered: DashboardUnit[];
  filteredDashboardNodes: SpaceNodeX[] = [];
  favoritesOnly = false;

  pendingExpandSpace: string;

  treeOptions = {
    displayField: 'title'
  };

  dashboardUnits$ = this.dashboardUnitsQuery.select().pipe(
    tap(x => {
      let previousDashboardUnits = this.dashboardUnits ?? [];

      let nonDraftDashboardUnits = makeSpaceUnits({
        spaceNodes: x.dashboardSpaceNodes
      }).map(spaceUnit => spaceUnitToDashboardUnit({ spaceUnit: spaceUnit }));

      this.dashboardUnits = [
        ...x.dashboardUnitDrafts,
        ...nonDraftDashboardUnits
      ];

      let dashboardToExpand: DashboardUnit;
      let dashboardToScroll: DashboardUnit;

      this.dashboardUnits.forEach(dashboard => {
        let previousDashboard = previousDashboardUnits.find(
          previous => previous.dashboardId === dashboard.dashboardId
        );

        let dashboardDisplaySpace = dashboard.space;

        let previousDisplaySpace = isDefined(previousDashboard)
          ? previousDashboard.space
          : undefined;

        let isInitialLoad = previousDashboardUnits.length === 0;

        let isNewSavedDashboard =
          isDefined(previousDashboard) === false && dashboard.draft === false;

        let isSavedFromDraft =
          isDefined(previousDashboard) === true &&
          previousDashboard.draft === true &&
          dashboard.draft === false;

        let isDisplaySpaceChanged =
          previousDisplaySpace !== dashboardDisplaySpace;

        let shouldExpand =
          isInitialLoad === false &&
          isDefinedAndNotEmpty(dashboardDisplaySpace) === true &&
          (isNewSavedDashboard === true ||
            isSavedFromDraft === true ||
            isDisplaySpaceChanged === true);

        if (
          isInitialLoad === false &&
          isDisplaySpaceChanged === true &&
          dashboard.dashboardId === this.dashboard?.dashboardId
        ) {
          dashboardToScroll = dashboard;
        }

        if (
          shouldExpand === true &&
          (isUndefined(dashboardToExpand) ||
            dashboard.dashboardId === this.dashboard?.dashboardId)
        ) {
          dashboardToExpand = dashboard;
        }
      });

      this.pendingExpandSpace = isDefined(dashboardToExpand)
        ? dashboardToExpand.space
        : undefined;

      this.updateFiltered({ dashboardSpaceNodes: x.dashboardSpaceNodes });

      if (isDefined(dashboardToScroll)) {
        this.pendingExpandSpace = undefined;

        setTimeout(() => {
          this.scrollToSelectedDashboard({ isSmooth: true });
        }, 0);
      } else if (isDefined(this.pendingExpandSpace)) {
        let space = this.pendingExpandSpace;

        this.pendingExpandSpace = undefined;

        setTimeout(() => {
          this.expandSpacePath({ space: space });
        }, 0);
      }

      this.cd.detectChanges();
    })
  );

  checkRunning$: Subscription;

  readonly queryAction: QueryAction = new QueryAction();

  isCompleted = true;
  lastCompletedQuery: Query;

  refreshSeconds = 0;
  refreshProgress = 0;
  refreshSubscription: Subscription;
  refreshId: string;

  isAutoRun = true;
  isAutoRun$ = this.uiQuery.isAutoRun$.pipe(
    tap(x => {
      this.isAutoRun = x;
      this.resetRefreshIfUnavailable();
      this.cd.detectChanges();
    })
  );

  alias: string;
  alias$ = this.userQuery.alias$.pipe(
    tap(x => {
      this.alias = x;
      this.resetRefreshIfUnavailable();
      this.cd.detectChanges();
    })
  );

  dashboard: DashboardX;
  dashboard$ = this.dashboardQuery.select().pipe(
    tap(x => {
      this.dashboard = x;

      this.filteredDashboardNodes = this.spaceUiService.markSelectedAncestors({
        nodes: this.filteredDashboardNodes,
        selectedUnitId: this.dashboard?.dashboardId
      });

      this.checkQueries();

      this.isAutoRun = this.uiQuery.getValue().isAutoRun;
      if (
        this.isAutoRun === true &&
        this.dashboard.dashboardId !== this.refreshId
      ) {
        this.setRefreshInterval({ intervalSeconds: 0 });
      }
      this.checkAutoRun();

      this.cd.detectChanges();

      this.uiService.setProjectDashboardLink({
        dashboardId: this.dashboard.dashboardId
      });
    })
  );

  word: string;

  readonly previewSearch = (word: string): SearchNode[] =>
    this.spaceUiService.makeSearchPreview({
      nodes: this.dashboardUnitsQuery.getValue().dashboardSpaceNodes,
      word: word
    });

  lastUrl: string;

  get highlightedDashboardId(): string {
    let dashboardId: string =
      this.navigateService.getPendingItemId({ route: PATH_DASHBOARD }) ??
      this.dashboard?.dashboardId;

    return dashboardId;
  }

  get toolbarListPath(): string {
    let path: string = this.navigateService.getOptimisticLastPath({
      lastPath: this.lastUrl
    });

    return path;
  }

  routerEvents$ = this.router.events.pipe(
    filter(ev => ev instanceof NavigationEnd),
    tap((x: any) => {
      let ar = x.url.split('?')[0].split('/');
      this.lastUrl = ar[ar.length - 1];
      this.cd.detectChanges();
    })
  );

  constructor(
    private spinnerService: SpinnerService,
    private router: Router,
    private route: ActivatedRoute,
    private cd: ChangeDetectorRef,
    private fb: FormBuilder,
    private uiQuery: UiQuery,
    private uiService: UiService,
    private dashboardService: DashboardService,
    private structDashboardResolver: StructDashboardResolver,
    private structQuery: StructQuery,
    private apiService: ApiService,
    private navQuery: NavQuery,
    private userQuery: UserQuery,
    private dashboardUnitsQuery: DashboardUnitsQuery,
    private dashboardUnitsFilteredQuery: DashboardUnitsFilteredQuery,
    private dashboardQuery: DashboardQuery,
    private modelsQuery: ModelsQuery,
    private memberQuery: MemberQuery,
    private myDialogService: MyDialogService,
    private navigateService: NavigateService,
    private location: Location,
    private title: Title,
    private spaceUiService: SpaceUiService,
    private unitsUiService: UnitsUiService
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    let ar = this.router.url.split('?')[0].split('/');
    this.lastUrl = ar[ar.length - 1];

    let uiState = this.uiQuery.getValue();

    this.timezoneForm.controls['timezone'].setValue(uiState.timezone);

    this.uiQuery.updatePart({
      showDashboardsLeftPanel: true,
      showTileParameters: false
    });

    setTimeout(() => {
      this.scrollToSelectedDashboard({ isSmooth: false });
    });

    this.startCheckRunning();
  }

  startCheckRunning() {
    this.checkRunning$ = interval(3000)
      .pipe(
        concatMap(() => {
          if (this.isCompleted === false) {
            return this.getQueriesObservable();
          } else {
            return of(1);
          }
        })
      )
      .subscribe();
  }

  stopCheckRunning() {
    if (isDefined(this.checkRunning$)) {
      this.checkRunning$?.unsubscribe();
    }
  }

  dashboardSaveAs(item: { event: MouseEvent }): void {
    let { event } = item;

    event.stopPropagation();

    if (this.isExplorer === false || this.alias === this.restrictedUserAlias) {
      return;
    }

    this.myDialogService.showDashboardSaveAs({
      apiService: this.apiService,
      dashboards: this.dashboardUnits.filter(
        x => x.draft === false && isDefined(x.dashboardId)
      ),
      dashboard: this.dashboard
    });
  }

  async navigateToSearchDashboard(item: { id: string }): Promise<void> {
    let { id } = item;

    let unit: DashboardUnit = this.dashboardUnits?.find(
      dashboard => dashboard.dashboardId === id && dashboard.draft === false
    );

    if (isUndefined(unit)) {
      return;
    }

    if (this.showDashboardsLeftPanel === false) {
      this.toggleShowLeft();
    }

    await this.navigateService.navigateToDashboard({
      dashboardId: id
    });

    if (
      this.dashboard?.dashboardId === id &&
      isDefinedAndNotEmpty(unit.space)
    ) {
      this.expandSpacePath({ space: unit.space });
    }
  }

  applySearch(item: { word: string }): void {
    let { word } = item;

    this.word = word;

    this.updateFiltered({
      dashboardSpaceNodes:
        this.dashboardUnitsQuery.getValue().dashboardSpaceNodes
    });

    if (
      isDefinedAndNotEmpty(this.word) &&
      this.showDashboardsLeftPanel === false
    ) {
      this.toggleShowLeft();
    }

    this.cd.detectChanges();
  }

  updateFiltered(item: { dashboardSpaceNodes: SpaceNode[] }) {
    let { dashboardSpaceNodes } = item;

    let searchNodes: SpaceNode[] = dashboardSpaceNodes ?? [];

    let dashboardMatchedIds: Set<string> | undefined;

    if (isDefinedAndNotEmpty(this.word)) {
      let matchedUnits: SpaceUnit[] = this.spaceUiService.matchUnits({
        nodes: searchNodes,
        word: this.word
      });

      dashboardMatchedIds = new Set(matchedUnits.map(unit => unit.unitId));
    }

    let visibleNodes = this.spaceUiService.makeVisibleSpaceNodes({
      nodes: searchNodes,
      unitMatchedIds: dashboardMatchedIds
    });

    let draftDashboards = this.dashboardUnits.filter(x => x.draft === true);

    let filteredDashboardNodes =
      this.favoritesOnly === true
        ? this.spaceUiService.flattenFavoriteSpaceNodes({ nodes: visibleNodes })
        : visibleNodes;

    let dashboardsFilteredByWord = makeSpaceUnits({
      spaceNodes: visibleNodes
    }).map(spaceUnit => spaceUnitToDashboardUnit({ spaceUnit: spaceUnit }));

    this.dashboardUnitsFiltered = [
      ...draftDashboards,
      ...dashboardsFilteredByWord
    ].sort((a, b) => {
      let aTitle = (a.title || a.dashboardId).toUpperCase();
      let bTitle = (b.title || b.dashboardId).toUpperCase();

      return b.draft === true && a.draft !== true
        ? 1
        : a.draft === true && b.draft !== true
          ? -1
          : aTitle > bTitle
            ? 1
            : bTitle > aTitle
              ? -1
              : 0;
    });

    this.dashboardUnitsFilteredQuery.update({
      dashboardUnitsFiltered: this.dashboardUnitsFiltered
    });

    this.filteredDraftsLength = this.dashboardUnitsFiltered.filter(
      y => y.draft === true
    ).length;

    this.filteredDashboardNodes = this.spaceUiService.markSelectedAncestors({
      nodes: filteredDashboardNodes,
      selectedUnitId: this.dashboard?.dashboardId
    });
  }

  newDashboard() {
    this.myDialogService.shoCreateDashboard({
      apiService: this.apiService
    });
  }

  navToDashboard(dashboardId: string) {
    this.navigateService.navigateToDashboard({
      dashboardId: dashboardId
    });
  }

  navToDashboardsList() {
    if (this.toolbarListPath !== this.pathDashboardsList) {
      this.title.setTitle(this.pageTitle);

      this.navigateService.navigateToDashboardsList();
    }
  }

  deleteDrafts() {
    this.dashboardService.deleteDraftDashboards({
      dashboardIds: this.dashboardUnitsFiltered
        .filter(x => x.draft === true)
        .map(x => x.dashboardId)
    });
  }

  deleteDraftDashboard(event: any, dashboardUnit: DashboardUnit) {
    event.stopPropagation();

    this.dashboardService.deleteDraftDashboards({
      dashboardIds: [dashboardUnit.dashboardId]
    });
  }

  dashboardTreeNodeOnClick(item: { node: TreeNode }) {
    let { node } = item;

    if (node.data.type === 'spaceFolder') {
      node.toggleActivated();

      if (node.hasChildren) {
        node.toggleExpanded();
      }
    } else {
      this.navToDashboard(node.data.unitId);
    }
  }

  collapseDashboardsTree() {
    this.dashboardsTree?.treeModel?.collapseAll();
  }

  setFavoritesOnly(item: { event: MouseEvent; favoritesOnly: boolean }) {
    let { event, favoritesOnly } = item;

    event.stopPropagation();

    this.favoritesOnly = favoritesOnly;

    this.updateFiltered({
      dashboardSpaceNodes:
        this.dashboardUnitsQuery.getValue().dashboardSpaceNodes
    });

    this.cd.detectChanges();
  }

  toggleFavoriteDashboard(item: { event: MouseEvent; dashboardId: string }) {
    let { event, dashboardId } = item;

    let dashboardsState = this.dashboardUnitsQuery.getValue();
    let previousDashboardSpaceNodes = dashboardsState.dashboardSpaceNodes;

    let dashboard = makeSpaceUnits({
      spaceNodes: dashboardsState.dashboardSpaceNodes
    }).find(x => x.unitId === dashboardId) as any;

    let isFavorite = dashboard?.isFavorite === true;

    let newDashboardSpaceNodes = this.unitsUiService.updateSpaceUnitFavorite({
      spaceNodes: dashboardsState.dashboardSpaceNodes,
      unitId: dashboardId,
      isFavorite: isFavorite === false
    });

    event.stopPropagation();

    this.dashboardUnitsQuery.updatePart({
      dashboardSpaceNodes: newDashboardSpaceNodes
    });

    this.updateFiltered({
      dashboardSpaceNodes:
        this.dashboardUnitsQuery.getValue().dashboardSpaceNodes
    });

    this.cd.detectChanges();

    let nav = this.navQuery.getValue();

    let payload: ToBackendSetFavoriteRequest['input'] = {
      projectId: nav.projectId,
      type: 'Dashboard',
      targetId: dashboardId,
      isFavorite: isFavorite === false
    };

    this.apiService
      .req({
        route: 'api/ToBackendSetFavorite',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Failure') {
            return;
          }

          this.dashboardUnitsQuery.updatePart({
            dashboardSpaceNodes: previousDashboardSpaceNodes
          });

          this.updateFiltered({
            dashboardSpaceNodes:
              this.dashboardUnitsQuery.getValue().dashboardSpaceNodes
          });

          this.cd.detectChanges();
        }),
        take(1)
      )
      .subscribe();
  }

  timezoneChange(item: { timezone: string }): void {
    let { timezone } = item;

    this.timezoneForm.controls['timezone'].setValue(timezone);

    this.uiQuery.updatePart({ timezone: timezone });
    this.uiService.setUserUi({ timezone: timezone });

    let uiState = this.uiQuery.getValue();

    if (isDefined(this.dashboard.dashboardId)) {
      this.structDashboardResolver
        .resolveRoute({
          dashboardId: this.dashboard.dashboardId,
          route: this.route.snapshot,
          timezone: uiState.timezone,
          skipCache: true
        })
        .pipe(
          tap(x => {
            let uiStateB = this.uiQuery.getValue();

            let url = this.router
              .createUrlTree([], {
                relativeTo: this.route,
                queryParams: {
                  timezone: uiStateB.timezone
                }
              })
              .toString();

            this.location.go(url);
          }),
          take(1),
          this.spinnerService.appTrack()
        )
        .subscribe();
    }
  }

  scrollToSelectedDashboard(item: { isSmooth: boolean }) {
    let { isSmooth } = item;

    if (this.dashboard && this.showDashboardsLeftPanel === true) {
      let dashboardUnit = this.dashboardUnits?.find(
        x => x.dashboardId === this.dashboard.dashboardId
      );

      if (
        this.dashboard.draft === false &&
        isDefinedAndNotEmpty(dashboardUnit?.space)
      ) {
        this.expandSpacePath({ space: dashboardUnit?.space });
      }

      let selectedElement =
        this.leftDashboardsContainer.nativeElement.querySelector(
          `[dashboardId="${this.dashboard.dashboardId}"]`
        );

      if (selectedElement) {
        selectedElement.scrollIntoView({
          behavior: isSmooth === true ? 'smooth' : 'auto',
          block: 'center'
        });
      }
    }

    if (this.isInitialScrollCompleted === false) {
      this.isInitialScrollCompleted = true;
      this.cd.detectChanges();
    }
  }

  expandSpacePath(item: { space: string }) {
    let { space } = item;

    let path: string[] = this.spaceUiService.getExpansionPath({
      space: space,
      spaces: this.structQuery.getValue().spaces
    });

    path.forEach(currentSpace => {
      let node = this.dashboardsTree?.treeModel?.getNodeById(currentSpace);

      if (isDefined(node)) {
        node.expand();
      }
    });
  }

  addTile(): void {
    let nav: NavState = this.navQuery.getValue();

    let payload: ToBackendGetModelsRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId
    };

    this.isAddTileLoading.set(true);

    this.addTileSubscription = this.apiService
      .req({
        route: 'api/ToBackendGetModels',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetModelsOutput = resp.output;

          this.myDialogService.showDashboardAddTile({
            models: output.models.filter(model => model.hasAccess === true)
          });
        }),
        finalize(() => this.isAddTileLoading.set(false))
      )
      .subscribe();
  }

  editListeners(): void {
    let dashboard: DashboardX = this.dashboard;

    this.editListenersSubscription?.unsubscribe();

    this.isEditListenersLoading.set(true);

    this.editListenersSubscription = getListenerModels({
      apiService: this.apiService,
      nav: this.navQuery.getValue(),
      modelIds: dashboard.tiles.map(tile => tile.modelId)
    })
      .pipe(finalize(() => this.isEditListenersLoading.set(false)))
      .subscribe(models => {
        if (this.dashboard?.dashboardId === dashboard.dashboardId) {
          this.myDialogService.showDashboardEditListeners({
            dashboardService: this.dashboardService,
            models: models,
            dashboard: dashboard
          });
        }
      });
  }

  toggleShowLeft() {
    this.showDashboardsLeftPanel = !this.showDashboardsLeftPanel;

    this.uiQuery.updatePart({
      showDashboardsLeftPanel: this.showDashboardsLeftPanel
    });
  }

  changeAutoRun(item: { isAutoRun: boolean; intervalSeconds: number }): void {
    let { isAutoRun, intervalSeconds } = item;

    let isAutoRunChanged = this.isAutoRun !== isAutoRun;

    this.isAutoRun = isAutoRun;
    this.setRefreshInterval({ intervalSeconds: intervalSeconds });

    if (isAutoRunChanged) {
      this.checkAutoRun();
      this.uiQuery.updatePart({ isAutoRun: isAutoRun });
    }
  }

  checkAutoRun() {
    let newQueries = this.dashboard.tiles.filter(
      tile => isDefined(tile.query) && tile.query.status === 'New'
    );

    if (this.isAutoRun === true && newQueries.length > 0) {
      setTimeout(() => {
        this.run();
      }, 0);
    }
  }

  resetRefreshIfUnavailable(): void {
    if (
      this.refreshSeconds > 0 &&
      (!this.isAutoRun || this.alias === this.restrictedUserAlias)
    ) {
      this.setRefreshInterval({ intervalSeconds: 0 });
    }
  }

  setRefreshInterval(item: { intervalSeconds: number }): void {
    let { intervalSeconds } = item;

    this.refreshSeconds = intervalSeconds;
    this.refreshProgress = 0;

    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }

    this.refreshId = this.dashboard?.dashboardId;

    if (intervalSeconds === 0) {
      return;
    }

    let intervalMs = intervalSeconds * 1000;

    let part = intervalSeconds >= 5 * 60 ? 1000 : 50;

    this.refreshSubscription = interval(part).subscribe(() => {
      this.refreshProgress = Math.min(
        this.refreshProgress + (part / intervalMs) * 100,
        100
      );

      if (this.refreshProgress < 100) {
        this.cd.detectChanges();
      } else {
        this.refreshProgress = 0;
        this.cd.detectChanges();

        if (
          this.dashboard.tiles.findIndex(
            tile => tile.query?.status === 'Running'
          ) < 0
        ) {
          this.run();
        }
      }
    });
  }

  run() {
    if (isDefined(this.queryAction.pending())) {
      return;
    }

    this.stopCheckRunning();

    let nav: NavState;
    this.navQuery
      .select()
      .pipe(
        tap(x => {
          nav = x;
        }),
        take(1)
      )
      .subscribe();

    let payload: ToBackendRunQueriesRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId,
      mconfigIds: this.dashboard.tiles.map(tile => tile.mconfigId)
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

          let { runningQueries } = output;

          let newDashboard = Object.assign({}, this.dashboard, {
            tiles: this.dashboard.tiles.map(x => {
              let newTile = Object.assign({}, x);
              let query = runningQueries.find(q => q.queryId === x.queryId);
              newTile.query = query;
              return newTile;
            })
          });

          this.dashboardQuery.update(newDashboard);
          this.checkQueries();
          this.cd.detectChanges();
        }),
        tap(() => this.startCheckRunning()),
        this.queryAction.track({ isCancel: false })
      )
      .subscribe();
  }

  getQueriesObservable() {
    let nav = this.navQuery.getValue();

    let mconfigIds = this.dashboard.tiles
      .filter(tile => tile.query?.status === 'Running')
      .map(tile => tile.mconfigId);

    if (mconfigIds.length === 0) {
      return of(1);
    }

    let payload: ToBackendGetQueriesRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId,
      mconfigIds: mconfigIds,
      skipData: false
    };

    return this.apiService
      .req({
        route: 'api/ToBackendGetQueries',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type === 'Success') {
            let output: ToBackendGetQueriesOutput = resp.output;

            let { queries } = output;

            let newDashboard = Object.assign({}, this.dashboard, {
              tiles: this.dashboard.tiles.map(x => {
                let query = queries.find(q => q.queryId === x.queryId);

                let newTile = Object.assign({}, x, {
                  query: isDefined(query) ? query : x.query,
                  trackChangeId:
                    isUndefined(query) || query.status === 'Running'
                      ? x.trackChangeId
                      : makeTrackChangeId({
                          mconfig: x.mconfig,
                          query: query
                        })
                });
                return newTile;
              })
            });

            this.dashboardQuery.update(newDashboard);
            this.checkQueries();
            this.cd.detectChanges();
          }
        })
      );
  }

  checkQueries() {
    let newQueriesLength = [
      ...this.dashboard.tiles.filter(
        r => isDefined(r.query) && r.query.status === 'New'
      )
    ].map(r => r.query).length;

    let runningQueriesLength = [
      ...this.dashboard.tiles.filter(
        r => isDefined(r.query) && r.query.status === 'Running'
      )
    ].map(r => r.query).length;

    let completedQueries = [
      ...this.dashboard.tiles.filter(
        r => isDefined(r.query) && r.query.status === 'Completed'
      )
    ]
      .map(r => r.query)
      .sort((a, b) =>
        a.lastCompleteTs > b.lastCompleteTs
          ? 1
          : b.lastCompleteTs > a.lastCompleteTs
            ? -1
            : 0
      );

    if (
      newQueriesLength === 0 &&
      runningQueriesLength === 0 &&
      completedQueries.length > 0
    ) {
      this.isCompleted = true;
      this.lastCompletedQuery = completedQueries[completedQueries.length - 1];
    } else {
      this.isCompleted = false;
      this.lastCompletedQuery = undefined;
    }
  }

  ngOnDestroy() {
    this.addTileSubscription?.unsubscribe();
    this.editListenersSubscription?.unsubscribe();
    this.refreshSubscription?.unsubscribe();

    this.stopCheckRunning();
  }
}
