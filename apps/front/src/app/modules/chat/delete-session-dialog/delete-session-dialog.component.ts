import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit
} from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import { PROD_REPO_ID } from '#common/constants/top';
import type { ProjectExplorerSessionLink } from '#common/types/backend/parts/project-explorer-session-link';
import type { ToBackendDeleteSessionRequest } from '#common/types/backend/routes/sessions/delete-session/delete-session-request';
import type { NavState } from '#front/app/queries/nav.query';
import {
  SessionQuery,
  type SessionState
} from '#front/app/queries/session.query';
import { SessionsQuery } from '#front/app/queries/sessions.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ApiService } from '#front/app/services/api.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { UiService } from '#front/app/services/ui.service';

export type DeleteSessionDialogData = {
  apiService: ApiService;
  sessionId: string;
  title: string;
};

@Component({
  selector: 'm-delete-session-dialog',
  templateUrl: './delete-session-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule]
})
export class DeleteSessionDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<DeleteSessionDialogData>,
    private sessionQuery: SessionQuery,
    private sessionsQuery: SessionsQuery,
    private navigateService: NavigateService,
    private uiQuery: UiQuery,
    private uiService: UiService
  ) {}

  ngOnInit(): void {
    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  delete() {
    this.ref.close();

    let sessionId = this.ref.data.sessionId;

    let payload: ToBackendDeleteSessionRequest['input'] = {
      sessionId: sessionId
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendDeleteSession',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let sessions = this.sessionsQuery.getValue().sessions;
          let uiState = this.uiQuery.getValue();

          let sessionIds: string[] =
            uiState.permissionsAutoAcceptSessionIds ?? [];

          let links: ProjectExplorerSessionLink[] =
            uiState.projectExplorerSessionLinks ?? [];

          let removedSessionIds: Set<string> = new Set([
            sessionId,
            ...sessions
              .filter(s => s.repoId === sessionId)
              .map(s => s.sessionId),
            ...links
              .filter(link => link.repoId === sessionId)
              .map(link => link.sessionId)
          ]);

          this.sessionsQuery.updatePart({
            sessions: sessions.filter(s => !removedSessionIds.has(s.sessionId))
          });

          let newLinks: ProjectExplorerSessionLink[] = links.filter(
            link => !removedSessionIds.has(link.sessionId)
          );

          let newSessionIds: string[] = sessionIds.filter(
            id => !removedSessionIds.has(id)
          );

          if (
            newSessionIds.length !== sessionIds.length ||
            newLinks.length !== links.length
          ) {
            this.uiQuery.updatePart({
              permissionsAutoAcceptSessionIds: newSessionIds,
              projectExplorerSessionLinks: newLinks
            });

            void this.uiService.setUserUi({
              permissionsAutoAcceptSessionIds: newSessionIds,
              projectExplorerSessionLinks: newLinks
            });
          }

          let currentSession: SessionState = this.sessionQuery.getValue();

          let nav: NavState = this.navigateService.nav;

          if (nav?.repoId === sessionId) {
            void this.navigateService.navigateAfterBranchDeletion({
              repoId: PROD_REPO_ID,
              branchId: nav.projectDefaultBranch
            });
          } else if (
            currentSession?.sessionId === sessionId &&
            currentSession.type === 'Explorer'
          ) {
            void this.navigateService.navigateToExplorer({
              newSession: true
            });
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  cancel() {
    this.ref.close();
  }
}
