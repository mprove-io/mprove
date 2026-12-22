import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { combineLatest } from 'rxjs';
import { filter, map, tap } from 'rxjs/operators';
import { EXPLORER_PAGE_TITLE } from '#common/constants/page-titles';
import { PARAMETER_SESSION_ID } from '#common/constants/top';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ProjectExplorerSessionLink } from '#common/types/backend/parts/project-explorer-session-link';
import {
  ExplorerTabsQuery,
  type ExplorerTabsState
} from '#front/app/queries/explorer-tabs.query';
import { NavQuery, NavState } from '#front/app/queries/nav.query';
import {
  SessionQuery,
  type SessionState
} from '#front/app/queries/session.query';
import { SessionBundleQuery } from '#front/app/queries/session-bundle.query';
import { SessionEventsQuery } from '#front/app/queries/session-events.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ExplorerTabService } from '#front/app/services/explorer-tab.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { UiService } from '#front/app/services/ui.service';
import { CHAT_SCOPE } from '../chat/chat-scope.token';
import type { ExplorerTab, ExplorerTabContent } from './explorer-tab.interface';

@Component({
  standalone: false,
  selector: 'm-explorer',
  templateUrl: './explorer.component.html',
  providers: [{ provide: CHAT_SCOPE, useValue: 'explorer' }]
})
export class ExplorerComponent implements OnInit {
  pageTitle = EXPLORER_PAGE_TITLE;

  showHistory = false;

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
      this.cd.detectChanges();
    })
  );

  isSessionRoute = false;

  private routeSessionId: string;

  showContent = true;

  showContent$ = this.uiQuery.showContent$.pipe(
    tap(showContent => {
      this.showContent = showContent;
      this.cd.detectChanges();
    })
  );

  tabs: ExplorerTab[] = [];

  tabs$ = this.explorerTabsQuery.tabs$.pipe(
    tap(tabs => {
      this.tabs = tabs;
      this.cd.detectChanges();
    })
  );

  activeTabId: string;

  activeTabId$ = this.explorerTabsQuery.activeTabId$.pipe(
    tap(activeTabId => {
      this.activeTabId = activeTabId;

      this.persistCurrentSessionLink({ tabId: activeTabId });

      if (activeTabId) {
        this.openExplorerTab({ tabId: activeTabId });
      }

      this.cd.detectChanges();
    })
  );

  activeTabContent: ExplorerTabContent | null;

  activeTabContent$ = combineLatest([
    this.explorerTabsQuery.activeTabId$,
    this.explorerTabsQuery.contents$
  ]).pipe(
    map(([activeTabId, contents]): ExplorerTabContent | null =>
      activeTabId ? (contents[activeTabId] ?? { status: 'idle' }) : null
    ),
    tap(content => {
      this.activeTabContent = content;
      this.cd.detectChanges();
    })
  );

  routerEvents$ = this.router.events.pipe(
    filter(ev => ev instanceof NavigationEnd),
    tap(() => {
      let wasSessionRoute = this.isSessionRoute;

      this.syncSessionRoute();

      if (wasSessionRoute && !this.isSessionRoute) {
        this.explorerTabService.stopAllPolling();
        this.sessionQuery.reset();
        this.sessionBundleQuery.reset();
        this.sessionEventsQuery.reset();
        this.explorerTabsQuery.resetTabs();
      }

      this.uiQuery.updatePart({
        showContent: true,
        showSessionInput: true
      });
      this.cd.detectChanges();
    })
  );

  constructor(
    private title: Title,
    private cd: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private navQuery: NavQuery,
    private sessionQuery: SessionQuery,
    private sessionBundleQuery: SessionBundleQuery,
    private sessionEventsQuery: SessionEventsQuery,
    private explorerTabsQuery: ExplorerTabsQuery,
    private explorerTabService: ExplorerTabService,
    private uiQuery: UiQuery,
    private uiService: UiService,
    protected readonly spinnerService: SpinnerService,
    private navigateService: NavigateService
  ) {}

  onTabSelect(tabId: string) {
    let state = this.explorerTabsQuery.getValue();

    if (state.activeTabId === tabId) return;

    this.explorerTabsQuery.setActive({ tabId: tabId });
  }

  onTabClose(tabId: string) {
    let session = this.sessionQuery.getValue();

    if (!session?.sessionId) return;

    this.explorerTabService.closeTab({
      sessionId: session.sessionId,
      tabId: tabId
    });
  }

  syntheticTile(content: { chart: any; mconfig: any }) {
    return content.chart?.tiles?.[0] ?? {};
  }

  trackTab(_index: number, tab: ExplorerTab) {
    return tab.id;
  }

  private openExplorerTab(item: { tabId: string }) {
    let state = this.explorerTabsQuery.getValue();

    let tab = state.tabs.find(t => t.id === item.tabId);

    if (!tab || !tab.chartId) return;

    let session = this.sessionQuery.getValue();

    if (!session?.sessionId) return;

    let content = state.contents[item.tabId];

    if (content?.status === 'ready') return;

    this.explorerTabService.openTab({
      sessionId: session.sessionId,
      tabId: item.tabId,
      chartId: tab.chartId
    });
  }

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    this.syncSessionRoute();

    this.uiQuery.updatePart({
      showContent: true,
      showSessionInput: true
    });
  }

  private syncSessionRoute(): void {
    let sessionId: string =
      this.route.snapshot.firstChild?.params[PARAMETER_SESSION_ID];

    if (isUndefined(sessionId)) {
      this.routeSessionId = undefined;

      this.isSessionRoute = false;

      let nav: NavState = this.navQuery.getValue();

      this.uiService.setProjectExplorerSessionLink({
        repoId: nav.repoId,
        branchId: nav.branchId,
        envId: nav.envId
      });

      return;
    }

    if (sessionId === this.routeSessionId) {
      return;
    }

    this.routeSessionId = sessionId;

    this.isSessionRoute = true;

    let state: ExplorerTabsState = this.explorerTabsQuery.getValue();

    if (state.sessionId !== sessionId) {
      return;
    }

    let nav: NavState = this.navQuery.getValue();

    let link: ProjectExplorerSessionLink = this.uiQuery
      .getValue()
      .projectExplorerSessionLinks?.find(
        link => link.projectId === nav.projectId
      );

    let isSavedTabOpen = state.tabs.some(tab => tab.id === link?.tabId);

    let tabId: string =
      link?.sessionId === sessionId && isSavedTabOpen
        ? link.tabId
        : state.activeTabId;

    if (tabId !== state.activeTabId) {
      this.explorerTabsQuery.setActive({ tabId: tabId });
    }

    this.persistCurrentSessionLink({ tabId: tabId });
  }

  toggleHistory(item: { trigger: HTMLButtonElement }): void {
    let { trigger } = item;

    trigger.blur();

    this.showHistory = !this.showHistory;
  }

  newChat(): void {
    void this.navigateService.navigateToExplorer({ newSession: true });
  }

  private persistCurrentSessionLink(item: { tabId: string }): void {
    let { tabId } = item;

    let session: SessionState = this.sessionQuery.getValue();

    if (
      !session?.sessionId ||
      session.sessionId !== this.routeSessionId ||
      this.explorerTabsQuery.getValue().sessionId !== session.sessionId
    ) {
      return;
    }

    this.uiService.setProjectExplorerSessionLink({
      sessionId: session.sessionId,
      repoId: session.repoId,
      branchId: session.branchId,
      envId: session.envId,
      tabId: tabId
    });
  }
}
