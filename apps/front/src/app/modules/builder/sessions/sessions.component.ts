import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  OnInit,
  Output
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, map, take, tap } from 'rxjs/operators';
import { PROVIDER_NAME_BY_ID } from '#common/constants/providers';
import type { SessionApi } from '#common/types/backend/parts/session/session-api';
import type { ToBackendArchiveSessionOutput } from '#common/types/backend/routes/sessions/archive-session/archive-session-output';
import type { ToBackendArchiveSessionRequest } from '#common/types/backend/routes/sessions/archive-session/archive-session-request';
import type { ToBackendGetSessionsListOutput } from '#common/types/backend/routes/sessions/get-sessions-list/get-sessions-list-output';
import type { ToBackendGetSessionsListRequest } from '#common/types/backend/routes/sessions/get-sessions-list/get-sessions-list-request';
import type { ToBackendPauseEditorSessionOutput } from '#common/types/backend/routes/sessions/pause-editor-session/pause-editor-session-output';
import type { ToBackendPauseEditorSessionRequest } from '#common/types/backend/routes/sessions/pause-editor-session/pause-editor-session-request';
import type { SessionApiX } from '#common/types/front/session/session-api-x';
import {
  groupSessionsByDate,
  type HistorySessionGroup
} from '#front/app/functions/group-sessions-by-date';
import { makeTitle } from '#front/app/functions/make-title';
import { verticalPositions } from '#front/app/modules/shared/popup-panel/popup-panel.component';
import { NavQuery } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { SessionQuery } from '#front/app/queries/session.query';
import { SessionBundleQuery } from '#front/app/queries/session-bundle.query';
import { SessionEventsQuery } from '#front/app/queries/session-events.query';
import { SessionsQuery } from '#front/app/queries/sessions.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { PopupDismissalService } from '#front/app/services/popup-dismissal.service';
import { SpinnerService } from '#front/app/services/spinner.service';

@Component({
  standalone: false,
  selector: 'm-sessions',
  templateUrl: './sessions.component.html',
  styleUrl: '../../shared/session-history-popup.scss'
})
export class SessionsComponent implements OnInit {
  @Output() close = new EventEmitter<void>();

  readonly popupPositions = verticalPositions;

  sessions: SessionApiX[] = [];
  sessionGroups: HistorySessionGroup[] = [];
  sessionsLoaded = false;
  hasMoreArchived = false;
  isLoadingArchived = false;
  archivedBeforeActivityTs: number = undefined;
  currentSession: SessionApi;
  isRefreshing = false;

  spinnerNameSessionsRefresh: string = 'SessionsRefresh';
  sessions$ = this.sessionsQuery.sessions$.pipe(
    tap(x => {
      this.sessions = x
        .filter(s => s.type === 'Editor')
        .map(s =>
          Object.assign({}, s, <SessionApiX>{
            displayTitle: makeTitle(s),
            providerLabel: PROVIDER_NAME_BY_ID[s.providerId] || s.providerId
          })
        )
        .sort((a, b) => b.lastActivityTs - a.lastActivityTs);
      this.sessionGroups = groupSessionsByDate({ sessions: this.sessions });

      this.cd.detectChanges();
    })
  );

  hasMoreArchived$ = this.sessionsQuery.hasMoreArchived$.pipe(
    tap(x => {
      this.hasMoreArchived = x;
      this.cd.detectChanges();
    })
  );

  session$ = this.sessionQuery.select().pipe(
    tap(x => {
      this.currentSession = x;
      this.cd.detectChanges();
    })
  );

  selectedRepoId: string;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.selectedRepoId = x.repoId;
      this.cd.detectChanges();
    })
  );

  constructor(
    private spinnerService: SpinnerService,
    private sessionsQuery: SessionsQuery,
    private sessionQuery: SessionQuery,
    private sessionEventsQuery: SessionEventsQuery,
    private uiQuery: UiQuery,
    private navQuery: NavQuery,
    private apiService: ApiService,
    private navigateService: NavigateService,
    private cd: ChangeDetectorRef,
    private myDialogService: MyDialogService,
    private sessionBundleQuery: SessionBundleQuery,
    private repoQuery: RepoQuery,
    private dismissal: PopupDismissalService,
    private destroyRef: DestroyRef
  ) {
    this.destroyRef.onDestroy(() => this.dismissal.closed({ popup: this }));
  }

  ngOnInit() {
    this.dismissal.opened({
      popup: this,
      close: () => this.close.emit()
    });

    this.loadSessions();
  }

  dismissBackdrop(item: { event: MouseEvent }): void {
    let { event } = item;

    this.dismissal.dismiss({ popup: this, backdropEvent: event });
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
      sessionType: 'Editor'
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

            if (
              currentSessionId &&
              currentSessionId === this.sessionQuery.getValue()?.sessionId
            ) {
              let freshCurrentSession = sessions.find(
                s => s.sessionId === currentSessionId
              );
              if (freshCurrentSession) {
                this.sessionQuery.update(freshCurrentSession);
              }
            }

            let hasMoreArchived = output.hasMoreArchived ?? false;

            this.sessionsQuery.updatePart({
              sessions: sessions,
              isListLoaded: true,
              hasMoreArchived: hasMoreArchived
            });
          }

          this.sessionsLoaded = true;
          this.archivedBeforeActivityTs = undefined;
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isRefreshing = false;

          if (!this.destroyRef.destroyed) {
            this.cd.detectChanges();
          }
        }),
        this.spinnerService.localTrack({
          name: this.spinnerNameSessionsRefresh
        })
      )
      .subscribe();
  }

  pauseSession(event: MouseEvent, session: SessionApiX) {
    event.stopPropagation();

    let sessionId = session.sessionId;

    let payload: ToBackendPauseEditorSessionRequest['input'] = {
      sessionId: sessionId
    };

    this.apiService
      .req({
        route: 'api/ToBackendPauseEditorSession',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendPauseEditorSessionOutput = resp.output;

          let respSession: SessionApi = output.session;

          if (respSession.status === 'Archived') {
            this.updatedArchivedSessions({
              session: session,
              respSession: respSession
            });
          } else {
            let sessions = this.sessionsQuery.getValue().sessions;
            let updated = sessions.map(s =>
              s.sessionId === sessionId
                ? {
                    ...s,
                    status: respSession.status,
                    archiveReason: respSession.archiveReason,
                    pauseReason: respSession.pauseReason
                  }
                : s
            );
            this.sessionsQuery.updatePart({ sessions: updated });

            let currentSession = this.sessionQuery.getValue();

            if (currentSession?.sessionId === sessionId) {
              this.sessionQuery.update({
                ...currentSession,
                status: respSession.status,
                archiveReason: respSession.archiveReason,
                pauseReason: respSession.pauseReason
              });
            }
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  archiveSession(event: MouseEvent, session: SessionApiX) {
    event.stopPropagation();

    let sessionId = session.sessionId;

    let payload: ToBackendArchiveSessionRequest['input'] = {
      sessionId: sessionId
    };

    this.apiService
      .req({
        route: 'api/ToBackendArchiveSession',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendArchiveSessionOutput = resp.output;

          let respSession: SessionApi = output.session;

          this.updatedArchivedSessions({
            session: session,
            respSession: respSession
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  private updatedArchivedSessions(item: {
    session: SessionApiX;
    respSession: SessionApi;
  }) {
    let { session, respSession } = item;
    let sessionId = session.sessionId;

    let sessions = this.sessionsQuery.getValue().sessions;

    if (
      this.archivedBeforeActivityTs !== undefined &&
      session.lastActivityTs >= this.archivedBeforeActivityTs
    ) {
      // Move to archived section
      let others = sessions.filter(s => s.sessionId !== sessionId);
      let nonArchived = others.filter(s => s.status !== 'Archived');

      let archived = others.filter(s => s.status === 'Archived');
      let archivedSession = {
        ...session,
        status: respSession.status,
        archiveReason: respSession.archiveReason,
        pauseReason: respSession.pauseReason
      };

      let insertIdx = archived.findIndex(
        s => s.lastActivityTs < archivedSession.lastActivityTs
      );
      if (insertIdx === -1) {
        archived.push(archivedSession);
      } else {
        archived.splice(insertIdx, 0, archivedSession);
      }

      this.sessionsQuery.updatePart({
        sessions: [...nonArchived, ...archived]
      });
    } else {
      // Remove from list
      let updated = sessions.filter(s => s.sessionId !== sessionId);
      this.sessionsQuery.updatePart({
        sessions: updated,
        hasMoreArchived: true
      });
    }

    let currentSession = this.sessionQuery.getValue();
    if (currentSession?.sessionId === sessionId) {
      this.navigateService.navigateToBuilder();
    }
  }

  loadArchivedSessions() {
    let projectId: string;

    this.navQuery.projectId$.pipe(take(1)).subscribe(x => {
      projectId = x;
    });

    let payload: ToBackendGetSessionsListRequest['input'] = {
      projectId: projectId,
      includeArchived: true,
      archivedLimit: 10,
      archivedBeforeActivityTs: this.archivedBeforeActivityTs,
      currentSessionId: this.currentSession?.sessionId,
      sessionType: 'Editor'
    };

    this.isLoadingArchived = true;
    this.cd.detectChanges();

    this.apiService
      .req({
        route: 'api/ToBackendGetSessionsList',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetSessionsListOutput = resp.output;

          let sessions = output.sessions;

          if (this.currentSession?.sessionId) {
            let freshCurrentSession = sessions.find(
              s => s.sessionId === this.currentSession?.sessionId
            );

            if (freshCurrentSession) {
              this.sessionQuery.update(freshCurrentSession);
            }
          }

          let hasMoreArchived = output.hasMoreArchived ?? false;

          this.sessionsQuery.updatePart({
            sessions: sessions,
            hasMoreArchived: hasMoreArchived
          });

          let archivedSessions: SessionApi[] = sessions.filter(
            s =>
              s.status === 'Archived' &&
              s.sessionId !== this.currentSession?.sessionId
          );

          if (archivedSessions.length > 0) {
            this.archivedBeforeActivityTs =
              archivedSessions[archivedSessions.length - 1].lastActivityTs;
          }
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoadingArchived = false;

          if (!this.destroyRef.destroyed) {
            this.cd.detectChanges();
          }
        })
      )
      .subscribe();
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

  openSession(item: { session: SessionApi }): void {
    let { session } = item;

    if (session.sessionId === this.currentSession?.sessionId) {
      return;
    }

    if (this.currentSession?.sessionId) {
      this.uiQuery.updatePart({ showContent: false });
      this.sessionBundleQuery.reset();
      this.sessionEventsQuery.reset();
      this.sessionQuery.update({ ...session, firstMessage: undefined });

      if (session.repoId !== this.navQuery.getValue().repoId) {
        this.repoQuery.updatePart({
          repoStatus: 'Ok',
          repoError: undefined,
          changesToCommit: [],
          changesToPush: []
        });
      }
    }

    void this.navigateService.navigateToSession({
      sessionId: session.sessionId,
      repoId: session.repoId,
      branchId: session.branchId,
      envId: session.envId
    });
  }
}
