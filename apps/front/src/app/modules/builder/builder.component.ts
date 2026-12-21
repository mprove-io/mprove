import { Location } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  type ElementRef,
  OnInit,
  ViewChild
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  type Navigation,
  NavigationEnd,
  Router,
  type UrlTree
} from '@angular/router';
import { EMPTY, of } from 'rxjs';
import { filter, map, switchMap, take, tap } from 'rxjs/operators';
import { BUILDER_PAGE_TITLE } from '#common/constants/page-titles';
import {
  PATH_FILE,
  PATH_NEW_SESSION,
  PATH_SELECT_FILE,
  PATH_SESSION
} from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ToBackendGetRepoOutput } from '#common/types/backend/routes/repos/get-repo/get-repo-output';
import type { ToBackendGetRepoRequest } from '#common/types/backend/routes/repos/get-repo/get-repo-request';
import type { ToBackendPullRepoOutput } from '#common/types/backend/routes/repos/pull-repo/pull-repo-output';
import type { ToBackendPullRepoRequest } from '#common/types/backend/routes/repos/pull-repo/pull-repo-request';
import type { ToBackendPushRepoOutput } from '#common/types/backend/routes/repos/push-repo/push-repo-output';
import type { ToBackendPushRepoRequest } from '#common/types/backend/routes/repos/push-repo/push-repo-request';
import {
  type BuilderLeft,
  builderLeftValues
} from '#common/types/front/builder/builder-left';
import {
  type BuilderRight,
  builderRightValues
} from '#common/types/front/builder/builder-right';
import { FileQuery, FileState } from '#front/app/queries/file.query';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery, NavState } from '#front/app/queries/nav.query';
import { RepoQuery, RepoState } from '#front/app/queries/repo.query';
import { SessionQuery, SessionState } from '#front/app/queries/session.query';
import { SessionBundleQuery } from '#front/app/queries/session-bundle.query';
import { SessionEventsQuery } from '#front/app/queries/session-events.query';
import { StructQuery, StructState } from '#front/app/queries/struct.query';
import { UiQuery, type UiState } from '#front/app/queries/ui.query';
import { UserQuery, UserState } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { FileService } from '#front/app/services/file.service';
import { MergeDraftService } from '#front/app/services/merge-draft.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { CHAT_SCOPE } from '../chat/chat-scope.token';
import type { SessionInfoSnapshot } from './builder-right/session-info/session-info.component';
import { RecentFilesService } from './editor-file-picker/recent-files.service';
import { FileAutosaveService } from './file-autosave.service';

@Component({
  standalone: false,
  selector: 'm-builder',
  templateUrl: './builder.component.html',
  providers: [
    FileAutosaveService,
    RecentFilesService,
    { provide: CHAT_SCOPE, useValue: 'builder' }
  ],
  host: { '(window:beforeunload)': 'preventUnsavedExit({ event: $event })' }
})
export class BuilderComponent implements OnInit {
  pageTitle = BUILDER_PAGE_TITLE;

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
      this.cd.detectChanges();
    })
  );

  file: FileState;
  file$ = this.fileQuery.select().pipe(
    tap(x => {
      this.file = x;
      this.cd.detectChanges();
    })
  );

  @ViewChild('pushStatusDialog', { static: true })
  private pushStatusDialog: ElementRef<HTMLDialogElement>;

  repo: RepoState;
  repo$ = this.repoQuery.select().pipe(
    tap(x => {
      this.repo = x;
      this.cd.detectChanges();
    })
  );

  struct: StructState;
  readonly validationStatus$ = this.structQuery.validationStatus$;
  struct$ = this.structQuery.select().pipe(
    tap(x => {
      this.struct = x;
      this.cd.detectChanges();
    })
  );

  pathNewSession = PATH_NEW_SESSION;
  pathSelectFile = PATH_SELECT_FILE;

  lastUrl: string;
  private isFileRoute = false;
  private fileView?: BuilderLeft;
  isSessionRoute = false;
  showSessions = false;
  fileSessionInfo: SessionInfoSnapshot;

  private sessionWorkspacePath: string;

  routerEvents$ = this.router.events.pipe(
    filter(ev => ev instanceof NavigationEnd),
    tap((event: NavigationEnd) => {
      let wasSessionRoute = this.isSessionRoute;

      this.syncRoute({ url: event.urlAfterRedirects });

      if (wasSessionRoute && !this.isSessionRoute) {
        this.resetSession();
      }

      this.uiQuery.updatePart({
        showContent: true,
        showSessionInput: true
      });
      this.cd.detectChanges();
    })
  );

  needSave = false;
  needSave$ = this.uiQuery.needSave$.pipe(tap(x => (this.needSave = x)));

  builderLeft: BuilderLeft = 'Tree';
  builderLeft$ = this.uiQuery.builderLeft$.pipe(
    tap(x => (this.builderLeft = x))
  );

  builderRight: BuilderRight = 'Validation';
  builderRight$ = this.uiQuery.builderRight$.pipe(
    tap(x => {
      this.builderRight = x;
      this.cd.detectChanges();
    })
  );

  isEditor: boolean;
  isEditor$ = this.memberQuery.isEditor$.pipe(
    tap(x => {
      this.isEditor = x;
      this.cd.detectChanges();
    })
  );

  isAdmin: boolean;
  isAdmin$ = this.memberQuery.isAdmin$.pipe(
    tap(x => {
      this.isAdmin = x;
      this.cd.detectChanges();
    })
  );

  user: UserState;
  user$ = this.userQuery.select().pipe(
    tap(x => {
      this.user = x;
      this.cd.detectChanges();
    })
  );

  showEventsButton = false;
  showEvents = false;
  showEvents$ = this.uiQuery.sessionShowEvents$.pipe(
    tap(x => {
      this.showEvents = x;
      this.cd.detectChanges();
    })
  );

  session: SessionState;
  sessionId$ = this.sessionQuery.select().pipe(
    tap(x => {
      this.session = x;
      this.cd.detectChanges();
    })
  );

  secondFileNodeId: string;
  secondFileNodeId$ = this.uiQuery.secondFileNodeId$.pipe(
    tap(x => {
      this.secondFileNodeId = x;

      this.saveFileSelection();
    })
  );

  constructor(
    public autosave: FileAutosaveService,
    private recentFiles: RecentFilesService,
    private location: Location,
    private router: Router,
    private cd: ChangeDetectorRef,
    private navQuery: NavQuery,
    private uiQuery: UiQuery,
    private fileQuery: FileQuery,
    private spinnerService: SpinnerService,
    public mergeDraftService: MergeDraftService,
    private repoQuery: RepoQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private fileService: FileService,
    private navigateService: NavigateService,
    private title: Title,
    private memberQuery: MemberQuery,
    private structQuery: StructQuery,
    private userQuery: UserQuery,
    private sessionQuery: SessionQuery,
    private sessionBundleQuery: SessionBundleQuery,
    private sessionEventsQuery: SessionEventsQuery
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    this.syncRoute({ url: this.router.url });

    if (!this.isSessionRoute) {
      this.resetSession();
    }
  }

  private syncRoute(item: { url: string }): void {
    let { url } = item;

    let segments: string[] = url.split('?')[0].split('/');

    let childPath: string = segments.at(-2);

    let workspacePath: string = segments.slice(0, -2).join('/');

    let wasSessionRoute = this.isSessionRoute;

    let wasSelectFile = this.lastUrl === PATH_SELECT_FILE;

    let navigation: Navigation = this.router.lastSuccessfulNavigation();

    this.lastUrl = segments[segments.length - 1];
    this.isFileRoute = childPath === PATH_FILE;
    this.isSessionRoute = childPath === PATH_SESSION;

    if (this.isSessionRoute) {
      this.sessionWorkspacePath = workspacePath;
      this.fileSessionInfo = undefined;
    } else if (
      childPath !== PATH_FILE ||
      workspacePath !== this.sessionWorkspacePath
    ) {
      this.sessionWorkspacePath = undefined;
      this.fileSessionInfo = undefined;
    } else if (wasSessionRoute) {
      let session: SessionState = this.sessionQuery.getValue();

      if (isDefined(session.sessionId)) {
        this.fileSessionInfo = {
          session: session,
          todos: this.sessionBundleQuery.getValue().todos
        };
      }
    }

    let urlTree: UrlTree = this.router.parseUrl(url);

    let { queryParams } = urlTree;

    let uiState: UiState = this.uiQuery.getValue();

    let left: BuilderLeft =
      builderLeftValues.find(value => value === queryParams['left']) ??
      (isDefined(queryParams['left']) ? 'Tree' : uiState.builderLeft);

    let right: BuilderRight =
      builderRightValues.find(value => value === queryParams['right']) ??
      (isDefined(queryParams['right']) ? 'Validation' : uiState.builderRight);

    let secondFileNodeId: string = uiState.secondFileNodeId;

    if (this.isFileRoute || this.lastUrl === PATH_SELECT_FILE) {
      if (this.fileView !== left) {
        secondFileNodeId =
          this.recentFiles.state({ view: left })?.secondFileNodeId ?? undefined;
      } else if (
        !wasSelectFile &&
        this.lastUrl === PATH_SELECT_FILE &&
        navigation?.trigger === 'imperative' &&
        navigation.extras.info !== this.navigateService.closeMainFile
      ) {
        secondFileNodeId = undefined;
      }

      this.fileView = left;
    }

    this.uiQuery.updatePart({
      builderLeft: left,
      secondFileNodeId: secondFileNodeId,
      builderRight:
        !this.isSessionRoute && !this.fileSessionInfo && right === 'Info'
          ? 'Validation'
          : right
    });

    this.saveFileSelection();
  }

  private saveFileSelection(): void {
    if (!this.isFileRoute && this.lastUrl !== PATH_SELECT_FILE) {
      return;
    }

    let file: FileState = this.fileQuery.getValue();

    this.recentFiles.select({
      view: this.fileView,
      fileId: !this.isFileRoute
        ? undefined
        : file.isMissing
          ? (this.recentFiles.state({ view: this.fileView })?.fileId ??
            undefined)
          : file.fileId,
      path: file.fileNodeId?.split('/').slice(1).join('/'),
      secondFileNodeId: this.uiQuery.getValue().secondFileNodeId
    });
  }

  private resetSession(): void {
    this.sessionQuery.reset();
    this.sessionBundleQuery.reset();
    this.sessionEventsQuery.reset();
  }

  newSession(): void {
    let segments: string[] = this.router.url.split('?')[0].split('/');

    let session: SessionState = this.sessionQuery.getValue();

    if (
      !session?.sessionId &&
      segments[segments.length - 1] === PATH_NEW_SESSION
    ) {
      return;
    }

    this.uiQuery.updatePart({ showContent: false });
    this.sessionBundleQuery.reset();
    this.sessionEventsQuery.reset();

    this.sessionQuery.update({ ...session, firstMessage: undefined });

    void this.navigateService.navigateToBuilder({ newSession: true });
  }

  toggleSessions(item: { trigger: HTMLButtonElement }): void {
    let { trigger } = item;

    trigger.blur();

    this.showSessions = !this.showSessions;
  }

  openSessionInfo(): void {
    if (this.isSessionRoute) {
      this.uiQuery.updatePart({ sessionShowEvents: false });
      this.setBuilderRight({ tab: 'Info' });

      return;
    }

    let { repoId, branchId, envId } = this.nav;

    void this.navigateService
      .navigateToSession({
        sessionId: repoId,
        repoId: repoId,
        branchId: branchId,
        envId: envId,
        right: 'Info' satisfies BuilderRight
      })
      .then(isNavigated => {
        if (isNavigated) {
          this.uiQuery.updatePart({
            secondFileNodeId: undefined,
            sessionShowEvents: false
          });
        }
      });
  }

  setBuilderRight(item: { tab: BuilderRight }): void {
    let { tab } = item;

    if (this.secondFileNodeId) {
      this.uiQuery.updatePart({ secondFileNodeId: undefined });
    }

    let isChangesLeft =
      (this.builderLeft === 'ChangesToCommit' ||
        this.builderLeft === 'ChangesToPush') &&
      isDefined(this.file.fileId);

    if (isChangesLeft) {
      if (this.autosave.blockUnsavedAction()) {
        return;
      }

      this.uiQuery.updatePart({ builderRight: tab });

      this.recentFiles.select({
        view: 'Tree',
        fileId: this.recentFiles.state({ view: 'Tree' })?.fileId ?? undefined
      });

      this.setBuilderLeft('Tree');

      return;
    }

    if (tab !== this.builderRight) {
      this.uiQuery.updatePart({ builderRight: tab });

      let urlTree: UrlTree = this.router.parseUrl(this.router.url);

      urlTree.queryParams['right'] = tab;

      this.location.replaceState(this.router.serializeUrl(urlTree));
    }
  }

  canDeactivate(): Promise<boolean> {
    return this.autosave.flush();
  }

  preventUnsavedExit(item: { event: Event }) {
    let { event } = item;

    if (this.needSave) {
      event.preventDefault();
    }
  }

  changesOnClick() {
    let hasChangesToPush = this.repo?.changesToPush?.length > 0;
    if (hasChangesToPush) {
      this.setBuilderLeft('ChangesToPush');
    } else {
      this.setBuilderLeft('ChangesToCommit');
    }
  }

  setBuilderLeft(x: BuilderLeft) {
    if (this.autosave.blockUnsavedAction()) {
      return;
    }

    if (x === this.builderLeft) {
      return;
    }

    if (this.isSessionRoute || this.lastUrl === this.pathNewSession) {
      this.uiQuery.updatePart({ builderLeft: x });

      let urlTree = this.router.parseUrl(this.router.url);
      urlTree.queryParams['left'] = x;
      this.location.replaceState(this.router.serializeUrl(urlTree));

      return;
    }

    let fileId: string = this.recentFiles.state({ view: x })?.fileId;

    if (isDefined(fileId)) {
      void this.navigateService.navigateToFileLine({
        builderLeft: x,
        encodedFileId: fileId
      });
    } else if (
      x === 'Tree' &&
      this.nav.repoType === 'session' &&
      isDefined(this.session?.sessionId)
    ) {
      void this.navigateService.navigateToSession({
        sessionId: this.session.sessionId,
        repoId: this.session.repoId,
        branchId: this.session.branchId,
        envId: this.session.envId,
        left: x
      });
    } else {
      void this.navigateService.navigateToBuilder({ left: x });
    }
  }

  toggleShowEvents() {
    this.uiQuery.updatePart({ sessionShowEvents: !this.showEvents });
  }

  newFile() {
    if (this.autosave.blockUnsavedAction()) {
      return;
    }

    this.myDialogService.showNewFile({
      apiService: this.apiService,
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId
    });
  }

  commit() {
    this.myDialogService.showCommit({
      apiService: this.apiService,
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      repoType: this.nav.repoType,
      branchId: this.nav.branchId,
      builderLeft: this.builderLeft,
      fileId: this.file.fileId
    });
  }

  push() {
    let payload: ToBackendPushRepoRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId
    };

    this.apiService
      .req({
        route: 'api/ToBackendPushRepo',
        payload: payload
      })
      .pipe(
        map(resp => {
          if (resp.type === 'Success') {
            let output: ToBackendPushRepoOutput = resp.output;

            this.repoQuery.update(output.repo);
            this.structQuery.update(output.struct);
            this.navQuery.updatePart({
              needValidate: output.needValidate
            });

            return true;
          }

          let { error } = resp;

          if (
            error.code === 'BACKEND_ERROR_RESPONSE_FROM_DISK' &&
            error.originalError?.code === 'DISK_REPO_STATUS_IS_NOT_NEED_PUSH' &&
            isDefined(error.originalError.displayData)
          ) {
            let { displayData } = error.originalError;

            let repo: RepoState = this.repoQuery.getValue();

            if (
              repo.projectId === payload.projectId &&
              repo.repoId === payload.repoId &&
              repo.currentBranchId === payload.branchId &&
              displayData.currentBranch === payload.branchId
            ) {
              this.repoQuery.updatePart({
                repoStatus: displayData.repoStatus,
                repoError: displayData.repoError,
                changesToCommit: displayData.changesToCommit,
                changesToPush: displayData.changesToPush
              });

              this.pushStatusDialog.nativeElement.showModal();
            }
          }

          return false;
        }),
        filter(isPushed => isPushed),
        switchMap(() =>
          isDefined(this.file.fileId)
            ? this.fileService.getFile({
                fileId: this.file.fileId,
                builderLeft: this.builderLeft
              })
            : of([])
        ),
        tap(x => {
          this.fileService.refreshSecondFile();
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  refreshMergedFiles() {
    if (isDefined(this.file.fileId)) {
      this.fileService
        .getFile({
          fileId: this.file.fileId,
          builderLeft: this.builderLeft
        })
        .pipe(take(1))
        .subscribe(() => this.fileService.refreshSecondFile());
    } else {
      this.fileService.refreshSecondFile();
    }
  }

  pull() {
    let payload: ToBackendPullRepoRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId
    };

    this.apiService
      .req({
        route: 'api/ToBackendPullRepo',
        payload: payload
      })
      .pipe(
        map(resp => {
          if (resp.type === 'Success') {
            let output: ToBackendPullRepoOutput = resp.output;

            this.mergeDraftService.apply({
              key: this.mergeDraftService.key(payload),
              output: output
            });

            return !output.isPreview;
          }

          return false;
        }),
        switchMap(isCompleted =>
          !isCompleted
            ? EMPTY
            : isDefined(this.file.fileId)
              ? this.fileService.getFile({
                  fileId: this.file.fileId,
                  builderLeft: this.builderLeft
                })
              : of([])
        ),
        tap(() => this.fileService.refreshSecondFile()),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  refresh() {
    let payload: ToBackendGetRepoRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId,
      isFetch: true
    };

    this.apiService
      .req({
        route: 'api/ToBackendGetRepo',
        payload: payload
      })
      .pipe(
        map(resp => {
          if (resp.type === 'Success') {
            let output: ToBackendGetRepoOutput = resp.output;

            this.repoQuery.update(output.repo);
            this.structQuery.update(output.struct);
            this.navQuery.updatePart({
              needValidate: output.needValidate
            });

            return true;
          } else {
            return false;
          }
        }),
        switchMap(x =>
          x === true && isDefined(this.file.fileId)
            ? this.fileService.getFile({
                fileId: this.file.fileId,
                builderLeft: this.builderLeft
              })
            : of([])
        ),
        tap(x => {
          this.fileService.refreshSecondFile();
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }
}
