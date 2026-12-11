import { computed, Injectable, type Signal } from '@angular/core';
import {
  type Navigation,
  PRIMARY_OUTLET,
  Router,
  type UrlSegment,
  type UrlTree
} from '@angular/router';
import { tap } from 'rxjs/operators';
import {
  EMPTY_CHART_ID,
  PATH_BRANCH,
  PATH_BUILDER,
  PATH_CHART,
  PATH_CHARTS_LIST,
  PATH_DASHBOARD,
  PATH_DASHBOARDS,
  PATH_DASHBOARDS_LIST,
  PATH_ENV,
  PATH_EXPLORER,
  PATH_FILE,
  PATH_MODEL,
  PATH_MODELS,
  PATH_MODELS_LIST,
  PATH_NEW_SESSION,
  PATH_ORG,
  PATH_PROFILE,
  PATH_PROJECT,
  PATH_REPO,
  PATH_REPORT,
  PATH_REPORTS,
  PATH_REPORTS_LIST,
  PATH_SELECT_FILE,
  PATH_SESSION
} from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { BuilderLeft } from '#common/types/front/builder/builder-left';
import { checkNavMain } from '../functions/check-nav-main';
import { makeQueryParams } from '../functions/make-query-params';
import { ModelQuery, ModelState } from '../queries/model.query';
import { NavQuery, NavState } from '../queries/nav.query';
import { UiQuery } from '../queries/ui.query';
import { UserQuery } from '../queries/user.query';

@Injectable({ providedIn: 'root' })
export class NavigateService {
  readonly pendingRouteSegments: Signal<string[]> = computed(() => {
    let navigation: Navigation = this.router.currentNavigation();

    let url: UrlTree = navigation?.finalUrl ?? navigation?.extractedUrl;

    let segments: string[] =
      url?.root.children[PRIMARY_OUTLET]?.segments.map(
        segment => segment.path
      ) ?? [];

    return segments;
  });

  private pendingProjectRouteSegments: Signal<string[]> = computed(() => {
    let segments: string[] = this.pendingRouteSegments();

    let currentSegments: UrlSegment[] =
      this.router.lastSuccessfulNavigation()?.finalUrl?.root.children[
        PRIMARY_OUTLET
      ]?.segments ?? [];

    // The project route is /org/:org/project/:project/repo/:repo/branch/:branch/env/:env.
    let projectRouteLength = 10;

    let routeSegments: string[] =
      currentSegments.length >= projectRouteLength &&
      currentSegments
        .slice(0, projectRouteLength)
        .every((segment, index) => segment.path === segments[index])
        ? segments.slice(projectRouteLength)
        : [];

    return routeSegments;
  });

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
    })
  );

  model: ModelState;
  model$ = this.modelQuery.select().pipe(
    tap(x => {
      this.model = x;
    })
  );

  userId: string;
  userId$ = this.userQuery.userId$.pipe(
    tap(x => {
      this.userId = x;
    })
  );

  constructor(
    private navQuery: NavQuery,
    private uiQuery: UiQuery,
    private modelQuery: ModelQuery,
    private userQuery: UserQuery,
    private router: Router
  ) {
    this.nav$.subscribe();
    this.model$.subscribe();
    this.userId$.subscribe();
  }

  async navigateTo(item: { navParts: string[] }) {
    let { navParts } = item;

    return this.router.navigate(navParts);
  }

  getOptimisticLastPath(item: { lastPath: string }): string {
    let { lastPath } = item;

    let path: string = this.pendingRouteSegments().at(-1) ?? lastPath;

    return path;
  }

  getPendingItemId(item: { route: string; trailingPath?: string }): string {
    let { route, trailingPath } = item;

    let segments: string[] = this.pendingProjectRouteSegments();

    let idIndex: number = segments.length - (isDefined(trailingPath) ? 2 : 1);

    let itemId: string =
      segments[idIndex - 1] === route &&
      (isDefined(trailingPath) === false || segments.at(-1) === trailingPath)
        ? segments[idIndex]
        : undefined;

    return itemId;
  }

  async navigateToProfile() {
    return this.router.navigate([PATH_PROFILE]);
  }

  async navigateToBuilder(item?: {
    repoId?: string;
    branchId?: string;
    left?: BuilderLeft;
    right?: string;
    newSession?: boolean;
  }) {
    let uiState = this.uiQuery.getValue();

    let left = item?.left || uiState.builderLeft;
    let right = item?.right || uiState.builderRight;

    let isLeftChanges = left === 'ChangesToCommit' || left === 'ChangesToPush';

    let centerPath =
      item?.newSession === true
        ? PATH_NEW_SESSION
        : isLeftChanges
          ? PATH_SELECT_FILE
          : PATH_SELECT_FILE;

    return this.router.navigate(
      [
        PATH_ORG,
        this.nav.orgId,
        PATH_PROJECT,
        this.nav.projectId,
        PATH_REPO,
        isDefined(item?.repoId) ? item.repoId : this.nav.repoId,
        PATH_BRANCH,
        isDefined(item?.branchId) ? item.branchId : this.nav.branchId,
        PATH_ENV,
        this.nav.envId,
        PATH_BUILDER,
        centerPath
      ],
      { queryParams: { left, right } }
    );
  }

  async navigateToExplorer(
    item: { repoId?: string; branchId?: string; newSession?: boolean } = {}
  ): Promise<boolean> {
    let { repoId, branchId, newSession } = item;

    let commands: string[] = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      repoId ?? this.nav.repoId,
      PATH_BRANCH,
      branchId ?? this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_EXPLORER
    ];

    if (newSession === true) {
      commands.push(PATH_NEW_SESSION);
    }

    let isNavigated: boolean = await this.router.navigate(commands);

    return isNavigated;
  }

  async navigateAfterBranchDeletion(item: {
    repoId: string;
    branchId: string;
  }): Promise<boolean> {
    let { repoId, branchId } = item;

    let urlParts: string[] = this.router.url.split('?')[0].split('/');

    if (urlParts[11] === PATH_EXPLORER) {
      return this.navigateToExplorer({
        repoId: repoId,
        branchId: branchId,
        newSession: true
      });
    }

    if (urlParts[11] === PATH_BUILDER) {
      return this.navigateToBuilder({ repoId: repoId, branchId: branchId });
    }

    let navArray: string[] = checkNavMain({
      navArray: [
        PATH_ORG,
        this.nav.orgId,
        PATH_PROJECT,
        this.nav.projectId,
        PATH_REPO,
        repoId,
        PATH_BRANCH,
        branchId,
        PATH_ENV,
        this.nav.envId
      ],
      urlParts: urlParts
    });

    return this.router.navigate(navArray);
  }

  async navigateToExplorerSession(item: {
    sessionId: string;
    repoId: string;
    branchId: string;
    envId: string;
  }) {
    let { sessionId, repoId, branchId, envId } = item;

    return this.router.navigate([
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      repoId,
      PATH_BRANCH,
      branchId,
      PATH_ENV,
      envId,
      PATH_EXPLORER,
      PATH_SESSION,
      sessionId
    ]);
  }

  async navigateToFileLine(item: {
    builderLeft?: BuilderLeft;
    encodedFileId: string;
    lineNumber?: number;
  }) {
    let { builderLeft, encodedFileId, lineNumber } = item;

    let uiState = this.uiQuery.getValue();

    let left = builderLeft || uiState.builderLeft;
    let right = uiState.builderRight;

    let ar: any[] = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_BUILDER,
      PATH_FILE,
      encodedFileId
    ];

    let queryParams: Record<string, any> = { left, right };

    if (isDefined(lineNumber)) {
      queryParams.line = lineNumber;
    }

    return this.router.navigate(ar, { queryParams });
  }

  async navigateToModels() {
    return this.router.navigate([
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_MODELS
    ]);
  }

  async navigateToChartsList(item: { modelId: string }) {
    let { modelId } = item;

    let navTo = isDefined(modelId)
      ? [
          PATH_ORG,
          this.nav.orgId,
          PATH_PROJECT,
          this.nav.projectId,
          PATH_REPO,
          this.nav.repoId,
          PATH_BRANCH,
          this.nav.branchId,
          PATH_ENV,
          this.nav.envId,
          PATH_MODELS,
          PATH_MODEL,
          modelId,
          PATH_CHARTS_LIST
        ]
      : [
          PATH_ORG,
          this.nav.orgId,
          PATH_PROJECT,
          this.nav.projectId,
          PATH_REPO,
          this.nav.repoId,
          PATH_BRANCH,
          this.nav.branchId,
          PATH_ENV,
          this.nav.envId,
          PATH_MODELS,
          PATH_CHARTS_LIST
        ];

    return this.router.navigate(navTo);
  }

  async navigateToModelsList(item: {
    modelId: string;
    search?: string;
  }): Promise<boolean> {
    let { modelId, search } = item;

    let navTo = isDefined(modelId)
      ? [
          PATH_ORG,
          this.nav.orgId,
          PATH_PROJECT,
          this.nav.projectId,
          PATH_REPO,
          this.nav.repoId,
          PATH_BRANCH,
          this.nav.branchId,
          PATH_ENV,
          this.nav.envId,
          PATH_MODELS,
          PATH_MODEL,
          modelId,
          PATH_MODELS_LIST
        ]
      : [
          PATH_ORG,
          this.nav.orgId,
          PATH_PROJECT,
          this.nav.projectId,
          PATH_REPO,
          this.nav.repoId,
          PATH_BRANCH,
          this.nav.branchId,
          PATH_ENV,
          this.nav.envId,
          PATH_MODELS,
          PATH_MODELS_LIST
        ];

    return this.router.navigate(navTo, {
      queryParams: { search: search || undefined }
    });
  }

  async navigateToChart(item: { modelId: string; chartId: string }) {
    let { modelId, chartId } = item;

    let uiState = this.uiQuery.getValue();

    if (chartId === EMPTY_CHART_ID && uiState.showSchema === false) {
      this.uiQuery.updatePart({ showSchema: true });
    }

    return this.router.navigate(
      [
        PATH_ORG,
        this.nav.orgId,
        PATH_PROJECT,
        this.nav.projectId,
        PATH_REPO,
        this.nav.repoId,
        PATH_BRANCH,
        this.nav.branchId,
        PATH_ENV,
        this.nav.envId,
        PATH_MODELS,
        PATH_MODEL,
        isDefined(modelId) ? modelId : this.model.modelId,
        PATH_CHART,
        chartId
      ],
      { queryParams: { timezone: uiState.timezone } }
    );
  }

  async navigateToDashboards(item?: { extra?: any }) {
    let navTo = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_DASHBOARDS
    ];

    return this.router.navigate(navTo);
  }

  async navigateToDashboardsList() {
    let navTo = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_DASHBOARDS,
      PATH_DASHBOARDS_LIST
    ];

    return this.router.navigate(navTo);
  }

  async navigateToDashboard(item: { dashboardId: string }) {
    let { dashboardId } = item;

    let uiState = this.uiQuery.getValue();

    return this.router.navigate(
      [
        PATH_ORG,
        this.nav.orgId,
        PATH_PROJECT,
        this.nav.projectId,
        PATH_REPO,
        this.nav.repoId,
        PATH_BRANCH,
        this.nav.branchId,
        PATH_ENV,
        this.nav.envId,
        PATH_DASHBOARDS,
        PATH_DASHBOARD,
        dashboardId
      ],
      { queryParams: { timezone: uiState.timezone } }
    );
  }

  async navigateToReports() {
    let navTo = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_REPORTS
    ];

    return this.router.navigate(navTo);
  }

  async navigateToReportsList() {
    let navTo = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_REPORTS,
      PATH_REPORTS_LIST
    ];

    return this.router.navigate(navTo);
  }

  async navigateToSession(item: {
    sessionId: string;
    repoId: string;
    branchId: string;
    envId: string;
    left?: BuilderLeft;
    right?: string;
  }) {
    let { sessionId, repoId, branchId, envId } = item;

    let uiState = this.uiQuery.getValue();

    let left = item.left || uiState.builderLeft;
    let right = item.right || uiState.builderRight;

    return this.router.navigate(
      [
        PATH_ORG,
        this.nav.orgId,
        PATH_PROJECT,
        this.nav.projectId,
        PATH_REPO,
        repoId,
        PATH_BRANCH,
        branchId,
        PATH_ENV,
        envId,
        PATH_BUILDER,
        PATH_SESSION,
        sessionId
      ],
      { queryParams: { left, right } }
    );
  }

  async navigateToReport(item: { reportId: string; skipDeselect?: boolean }) {
    let { reportId, skipDeselect } = item;

    let uiState = this.uiQuery.getValue();

    if (skipDeselect === false && isDefined(uiState.gridApi)) {
      uiState.gridApi.deselectAll();
    }

    let navTo = [
      PATH_ORG,
      this.nav.orgId,
      PATH_PROJECT,
      this.nav.projectId,
      PATH_REPO,
      this.nav.repoId,
      PATH_BRANCH,
      this.nav.branchId,
      PATH_ENV,
      this.nav.envId,
      PATH_REPORTS,
      PATH_REPORT,
      reportId
    ];

    return this.router.navigate(navTo, {
      queryParams: makeQueryParams({
        timezone: uiState.timezone,
        timeSpec: uiState.timeSpec,
        timeRangeFraction: uiState.timeRangeFraction
      })
    });
  }
}
