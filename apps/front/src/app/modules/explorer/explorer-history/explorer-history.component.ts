import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  OnInit,
  Output
} from '@angular/core';
import { finalize, map, take, tap } from 'rxjs/operators';
import {
  BRANCH_MAIN,
  PROD_REPO_ID,
  PROJECT_ENV_PROD
} from '#common/constants/top';
import type { SessionApi } from '#common/types/backend/parts/session/session-api';
import type { ToBackendGetSessionsListOutput } from '#common/types/backend/routes/sessions/get-sessions-list/get-sessions-list-output';
import type { ToBackendGetSessionsListRequest } from '#common/types/backend/routes/sessions/get-sessions-list/get-sessions-list-request';
import type { SessionApiX } from '#common/types/front/session/session-api-x';
import { makeTitle } from '#front/app/functions/make-title';
import { verticalPositions } from '#front/app/modules/shared/popup-panel/popup-panel.component';
import { NavQuery } from '#front/app/queries/nav.query';
import { SessionQuery } from '#front/app/queries/session.query';
import { SessionBundleQuery } from '#front/app/queries/session-bundle.query';
import { SessionEventsQuery } from '#front/app/queries/session-events.query';
import { SessionsQuery } from '#front/app/queries/sessions.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { PopupDismissalService } from '#front/app/services/popup-dismissal.service';
import { SpinnerService } from '#front/app/services/spinner.service';

type HistorySessionGroup = {
  title: string;
  sessions: SessionApiX[];
};

@Component({
  standalone: false,
  selector: 'm-explorer-history',
  templateUrl: './explorer-history.component.html',
  styleUrl: '../../shared/session-history-popup.scss'
})
export class ExplorerHistoryComponent implements OnInit {
  @Output() close = new EventEmitter<void>();

  readonly projectEnvProd = PROJECT_ENV_PROD;

  readonly popupPositions = verticalPositions;

  sessions: SessionApiX[] = [];
  sessionGroups: HistorySessionGroup[] = [];
  sessionsLoaded = false;
  isRefreshing = false;
  currentSession: SessionApi;
  spinnerNameExplorerHistoryRefresh: string = 'ExplorerHistoryRefresh';

  sessions$ = this.sessionsQuery.sessions$.pipe(
    tap(x => {
      this.sessions = x
        .filter(s => s.type === 'Explorer')
        .map(s =>
          Object.assign({}, s, <SessionApiX>{ displayTitle: makeTitle(s) })
        )
        .sort((a, b) => b.createdTs - a.createdTs);
      this.sessionGroups = this.groupSessions({ sessions: this.sessions });

      this.cd.detectChanges();
    })
  );

  session$ = this.sessionQuery.select().pipe(
    tap(x => {
      this.currentSession = x;
      this.cd.detectChanges();
    })
  );

  constructor(
    private sessionsQuery: SessionsQuery,
    private sessionQuery: SessionQuery,
    private sessionBundleQuery: SessionBundleQuery,
    private sessionEventsQuery: SessionEventsQuery,
    private uiQuery: UiQuery,
    private navQuery: NavQuery,
    private userQuery: UserQuery,
    private apiService: ApiService,
    private navigateService: NavigateService,
    private myDialogService: MyDialogService,
    private cd: ChangeDetectorRef,
    private spinnerService: SpinnerService,
    private dismissal: PopupDismissalService,
    destroyRef: DestroyRef
  ) {
    destroyRef.onDestroy(() => this.dismissal.closed({ popup: this }));
  }

  ngOnInit() {
    this.dismissal.opened({ popup: this, close: () => this.closeOverlay() });

    this.loadSessions();
  }

  showSessionBranch(item: { session: SessionApiX }): boolean {
    let { session } = item;

    let isBranchVisible: boolean =
      session.branchId !== BRANCH_MAIN || session.repoId !== PROD_REPO_ID;

    return isBranchVisible;
  }

  getSessionRepoLabel(item: { session: SessionApiX }): string {
    let { session } = item;

    let label: string =
      session.repoId === PROD_REPO_ID
        ? 'production'
        : session.repoId === this.userQuery.getValue().userId
          ? 'user'
          : 'session';

    return label;
  }

  groupSessions(item: { sessions: SessionApiX[] }) {
    let now = Date.now();
    let groups: HistorySessionGroup[] = [];

    item.sessions.forEach(session => {
      let title = this.makeGroupTitle({
        createdTs: session.createdTs,
        now: now
      });
      let group = groups.find(g => g.title === title);

      if (group) {
        group.sessions.push(session);
      } else {
        groups.push({ title: title, sessions: [session] });
      }
    });

    return groups;
  }

  makeGroupTitle(item: { createdTs: number; now: number }) {
    let date = new Date(item.createdTs);
    let startOfWeekdayGroupsTs = this.makeStartOfWeekdayGroupsTs({
      now: item.now
    });

    if (item.createdTs >= startOfWeekdayGroupsTs) {
      return new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date);
    }

    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  }

  makeStartOfWeekdayGroupsTs(item: { now: number }) {
    let date = new Date(item.now);

    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - 6);

    return date.getTime();
  }

  loadSessions() {
    let projectId: string;
    this.navQuery.projectId$.pipe(take(1)).subscribe(x => {
      projectId = x;
    });

    let currentSessionId =
      this.currentSession?.sessionId ?? this.sessionQuery.getValue()?.sessionId;

    let payload: ToBackendGetSessionsListRequest['input'] = {
      projectId: projectId,
      currentSessionId: currentSessionId,
      sessionType: 'Explorer'
    };

    this.isRefreshing = true;

    this.cd.detectChanges();

    this.apiService
      .req({
        route: 'api/ToBackendGetSessionsList',
        payload: payload
      })
      .pipe(
        map(resp => {
          if (resp.type === 'Success') {
            let output: ToBackendGetSessionsListOutput = resp.output;

            let sessions = output.sessions;

            if (currentSessionId) {
              let freshCurrentSession = sessions.find(
                s => s.sessionId === currentSessionId
              );
              if (freshCurrentSession) {
                this.sessionQuery.update(freshCurrentSession);
              }
            }

            this.sessionsQuery.updatePart({
              sessions: sessions,
              isListLoaded: true,
              hasMoreArchived: output.hasMoreArchived ?? false
            });
          }

          this.sessionsLoaded = true;
        }),
        take(1),
        finalize(() => {
          this.isRefreshing = false;

          this.cd.detectChanges();
        }),
        this.spinnerService.localTrack({
          name: this.spinnerNameExplorerHistoryRefresh
        })
      )
      .subscribe();
  }

  async openSession(session: SessionApi) {
    if (session.sessionId === this.currentSession?.sessionId) {
      return;
    }

    this.uiQuery.updatePart({ showContent: false });
    this.sessionBundleQuery.reset();
    this.sessionEventsQuery.reset();
    this.sessionQuery.update({ ...session, firstMessage: undefined });

    await this.navigateService.navigateToExplorerSession({
      sessionId: session.sessionId,
      repoId: session.repoId,
      branchId: session.branchId,
      envId: session.envId
    });
  }

  renameSession(event: MouseEvent, session: SessionApiX) {
    event.stopPropagation();

    this.myDialogService.showEditSessionTitle({
      apiService: this.apiService,
      sessionId: session.sessionId,
      title: makeTitle(session)
    });
  }

  deleteSession(event: MouseEvent, session: SessionApiX) {
    event.stopPropagation();

    this.myDialogService.showDeleteSession({
      apiService: this.apiService,
      sessionId: session.sessionId,
      title: makeTitle(session)
    });
  }

  trackBySessionId(_index: number, session: SessionApiX) {
    return session.sessionId;
  }

  trackByGroupTitle(_index: number, group: HistorySessionGroup) {
    return group.title;
  }

  closeOverlay() {
    this.dismissal.closed({ popup: this });

    this.close.emit();
  }
}
