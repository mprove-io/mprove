import {
  ChangeDetectorRef,
  Component,
  HostListener,
  ViewChild
} from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { filter, finalize, take, takeUntil, tap } from 'rxjs/operators';
import {
  PATH_BRANCH,
  PATH_BUILDER,
  PATH_ENV,
  PATH_FILE,
  PATH_ORG,
  PATH_PROJECT,
  PATH_REPO,
  PATH_REPORTS,
  PATH_SELECT_FILE
} from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { BranchValidationStatus } from '#common/types/backend/parts/branches/branch-validation-status';
import type { SessionApi } from '#common/types/backend/parts/session/session-api';
import type { ToBackendGetBranchesListOutput } from '#common/types/backend/routes/branches/get-branches-list/get-branches-list-output';
import type { ToBackendGetBranchesListRequest } from '#common/types/backend/routes/branches/get-branches-list/get-branches-list-request';
import type { ToBackendGetDevRepoStatusOutput } from '#common/types/backend/routes/repos/get-dev-repo-status/get-dev-repo-status-output';
import type { RepoStatus } from '#common/types/disk/parts/repo/repo-status';
import type { RepoType } from '#common/types/disk/parts/repo/repo-type';
import type { BranchItem } from '#common/types/front/repo/branch-item';
import { checkNavMain } from '#front/app/functions/check-nav-main';
import { makeBranchExtraId } from '#front/app/functions/make-branch-extra-id';
import { makeBranchExtraName } from '#front/app/functions/make-branch-extra-name';
import { makeTitle } from '#front/app/functions/make-title';
import type { CreateBranchDialogData } from '#front/app/modules/navbar/branch-select/create-branch-dialog/create-branch-dialog.component';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { FileQuery, FileState } from '#front/app/queries/file.query';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery, NavState } from '#front/app/queries/nav.query';
import { RepoQuery, RepoState } from '#front/app/queries/repo.query';
import { SessionQuery } from '#front/app/queries/session.query';
import { SessionBundleQuery } from '#front/app/queries/session-bundle.query';
import { SessionEventsQuery } from '#front/app/queries/session-events.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UserQuery, UserState } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { FileService } from '#front/app/services/file.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type BranchPickerItem = BranchItem & {
  pickerLabel: string;
  validationStatus?: BranchValidationStatus;
};

@Component({
  standalone: false,
  selector: 'm-branch-select',
  templateUrl: './branch-select.component.html'
})
export class BranchSelectComponent {
  readonly isSideMenu$ = this.uiQuery.isSideMenu$;

  @ViewChild('branchSelect', { static: false })
  branchSelectElement: FormPickerComponent<BranchPickerItem>;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.branchSelectElement?.close();
  }

  defaultBranch: string;

  repoStatusNeedCommit: RepoStatus = 'NeedCommit';

  readonly productionRepoType: RepoType = 'production';
  readonly sessionRepoType: RepoType = 'session';

  repo: RepoState;
  repo$ = this.repoQuery.select().pipe(
    tap(x => {
      this.repo = x;

      this.updatePickerItems();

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

  branchesList: BranchPickerItem[] = [];
  pickerItems: (BranchPickerItem & { disabled?: boolean })[] = [];
  private devRepo?: ToBackendGetDevRepoStatusOutput;
  branchesListLoading = false;
  branchesListLength = 0;
  sessionsList: SessionApi[] = [];

  selectedOrgId: string;
  selectedProjectId: string;
  selectedBranchItem: BranchPickerItem;
  selectedBranchExtraId: string;

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;

      let user: UserState;
      this.userQuery
        .select()
        .pipe(
          tap(y => (user = y)),
          take(1)
        )
        .subscribe();

      this.defaultBranch = this.nav.projectDefaultBranch;

      this.selectedOrgId = this.nav.orgId;
      this.selectedProjectId = this.nav.projectId;

      this.selectedBranchItem =
        isDefined(this.nav.projectId) && isDefined(this.nav.branchId)
          ? this.makeBranchItem({
              branchId: this.nav.branchId,
              repoId: this.nav.repoId,
              repoType: this.nav.repoType,
              alias: user.alias,
              userId: user.userId
            })
          : undefined;

      this.selectedBranchExtraId = this.selectedBranchItem?.extraId;

      this.branchesList =
        isDefined(this.selectedBranchItem) &&
        !this.branchesList.some(
          item => item.extraId === this.selectedBranchItem.extraId
        )
          ? [this.selectedBranchItem]
          : this.branchesList;

      this.updatePickerItems();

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

  needSave = false;
  needSave$ = this.uiQuery.needSave$.pipe(tap(x => (this.needSave = x)));

  routerEvents$ = this.router.events.pipe(
    filter(ev => ev instanceof NavigationEnd),
    tap(() => {
      this.closePendingBranchSelect();

      this.cd.detectChanges();
    })
  );

  constructor(
    private userQuery: UserQuery,
    private uiQuery: UiQuery,
    private memberQuery: MemberQuery,
    private navQuery: NavQuery,
    private fileQuery: FileQuery,
    private repoQuery: RepoQuery,
    private sessionQuery: SessionQuery,
    private sessionBundleQuery: SessionBundleQuery,
    private sessionEventsQuery: SessionEventsQuery,
    private apiService: ApiService,
    private navigateService: NavigateService,
    private fileService: FileService,
    private myDialogService: MyDialogService,
    private spinnerService: SpinnerService,
    private cd: ChangeDetectorRef,
    private router: Router
  ) {}

  checkedOutDevLabel: string;

  private get isDevRepoLoaded(): boolean {
    let isLoaded: boolean =
      this.nav?.repoType === 'dev' &&
      this.repo?.projectId === this.selectedProjectId &&
      this.repo?.repoId === this.nav.repoId &&
      isDefined(this.repo?.currentBranchId);

    return isLoaded;
  }

  private updatePickerItems(): void {
    let devRepo: ToBackendGetDevRepoStatusOutput = this.isDevRepoLoaded
      ? {
          currentBranchId: this.repo.currentBranchId,
          repoStatus: this.repo.repoStatus,
          changesToCommitCount: this.repo.changesToCommit.length
        }
      : this.devRepo;

    this.checkedOutDevLabel = this.branchesList.find(
      branch =>
        branch.repoType === 'dev' &&
        branch.branchId === devRepo?.currentBranchId
    )?.pickerLabel;

    this.pickerItems =
      devRepo?.repoStatus === 'NeedCommit' || devRepo?.changesToCommitCount > 0
        ? this.branchesList.map(branch => ({
            ...branch,
            disabled:
              branch.repoType === 'dev' &&
              branch.branchId !== devRepo.currentBranchId
          }))
        : this.branchesList;
  }

  openBranchSelect() {
    if (this.branchesListLoading) {
      return;
    }

    let user: UserState;
    this.userQuery
      .select()
      .pipe(
        tap(x => (user = x)),
        take(1)
      )
      .subscribe();

    this.branchesListLoading = true;

    let payload: ToBackendGetBranchesListRequest['input'] = {
      projectId: this.selectedProjectId,
      envId: this.nav.envId
    };

    let isLoaded = false;

    forkJoin({
      branches: this.apiService.req({
        route: 'api/ToBackendGetBranchesList',
        payload: payload
      }),
      devStatus:
        this.isEditor && !this.isDevRepoLoaded
          ? this.apiService.req({
              route: 'api/ToBackendGetDevRepoStatus',
              payload: { projectId: payload.projectId }
            })
          : of(undefined)
    })
      .pipe(
        tap(({ branches: resp, devStatus }) => {
          if (
            resp.type !== 'Success' ||
            payload.projectId !== this.selectedProjectId ||
            payload.envId !== this.nav.envId
          ) {
            return;
          }

          let output: ToBackendGetBranchesListOutput = resp.output;

          this.devRepo =
            devStatus?.type === 'Success' ? devStatus.output : undefined;

          this.memberQuery.update(output.userMember);
          this.sessionsList = output.sessionsList.filter(
            session => session.type === 'Editor'
          );

          this.branchesList = output.branchesList.map(y =>
            this.makeBranchItem({
              branchId: y.branchId,
              repoId: y.repoId,
              repoType: y.repoType,
              validationStatus: y.validationStatus,
              alias: user.alias,
              userId: user.userId
            })
          );

          let sortDefaultFirst = (a: BranchItem, b: BranchItem) => {
            if (a.branchId === this.defaultBranch) return -1;
            if (b.branchId === this.defaultBranch) return 1;
            return a.branchId.localeCompare(b.branchId);
          };

          let prodBranches = this.branchesList
            .filter(y => y.repoType === 'production')
            .sort(sortDefaultFirst);

          let devBranches = this.branchesList
            .filter(y => y.repoType === 'dev')
            .sort(sortDefaultFirst);

          let sessionBranches = this.branchesList
            .filter(y => y.repoType === 'session')
            .sort(sortDefaultFirst);

          this.branchesList =
            this.isEditor === true
              ? [...prodBranches, ...devBranches, ...sessionBranches]
              : [...prodBranches];

          this.branchesListLength = this.branchesList.length;

          this.updatePickerItems();

          isLoaded = true;
        }),
        take(1),
        finalize(() => {
          if (!isLoaded) {
            this.closePendingBranchSelect();
          }

          this.branchesListLoading = false;

          this.cd.detectChanges();
        })
      )
      .subscribe();
  }

  closePendingBranchSelect(): void {
    if (this.branchesListLoading) {
      this.branchSelectElement?.close();
    }
  }

  createNewBranch(item: {
    branchSelect: FormPickerComponent<BranchPickerItem>;
    event: MouseEvent;
  }): void {
    let { branchSelect, event } = item;

    event.stopPropagation();

    branchSelect.close();

    let dialogData: CreateBranchDialogData = {
      apiService: this.apiService,
      orgId: this.selectedOrgId,
      projectId: this.selectedProjectId,
      branchesList: this.branchesList,
      selectedBranchItem: this.selectedBranchItem
    };

    this.apiService
      .req({
        route: 'api/ToBackendGetDevRepoStatus',
        payload: { projectId: dialogData.projectId }
      })
      .pipe(
        this.spinnerService.appTrack(),
        takeUntil(
          this.router.events.pipe(
            filter(event => event instanceof NavigationStart)
          )
        ),
        take(1)
      )
      .subscribe(resp => {
        if (resp.type === 'Success') {
          this.myDialogService.showCreateBranch({
            ...dialogData,
            devRepo: resp.output
          });
        }
      });
  }

  mergeBranch(item: {
    branchSelect: FormPickerComponent<BranchPickerItem>;
    branch: BranchItem;
  }): void {
    let { branchSelect, branch } = item;

    branchSelect.close();

    this.myDialogService.showMergeBranch({
      apiService: this.apiService,
      fileService: this.fileService,
      projectId: this.selectedProjectId,
      repoId: this.nav.repoId,
      fileId: this.file.fileId,
      envId: this.nav.envId,
      currentBranch: this.selectedBranchItem,
      sourceBranchExtraId: branch.extraId,
      branchesList: this.branchesList
    });
  }

  deleteBranch(item: {
    branchSelect: FormPickerComponent<BranchPickerItem>;
    branch: BranchItem;
  }): void {
    let { branchSelect, branch } = item;

    branchSelect.close();

    if (branch.repoType === 'session') {
      let session: SessionApi = this.sessionsList.find(
        session => session.repoId === branch.repoId
      );

      this.myDialogService.showDeleteSession({
        apiService: this.apiService,
        sessionId: session?.sessionId ?? branch.repoId,
        title: isDefined(session) ? makeTitle(session) : branch.branchId
      });

      return;
    }

    let alias: string;
    this.userQuery.alias$
      .pipe(
        tap(x => (alias = x)),
        take(1)
      )
      .subscribe();

    this.myDialogService.showDeleteBranch({
      apiService: this.apiService,
      projectId: this.selectedProjectId,
      defaultBranch: this.defaultBranch,
      branchId: branch.branchId,
      repoId: branch.repoId,
      repoType: branch.repoType,
      alias: alias
    });
  }

  branchChange() {
    let newSelectedBranchItem = this.branchesList.find(
      x => x.extraId === this.selectedBranchExtraId
    );

    let urlParts = this.router.url.split('?')[0].split('/');

    if (urlParts[11] === PATH_REPORTS) {
      let uiState = this.uiQuery.getValue();
      uiState.gridApi?.deselectAll();
    }

    let baseNavArray = [
      PATH_ORG,
      this.selectedOrgId,
      PATH_PROJECT,
      this.selectedProjectId,
      PATH_REPO,
      newSelectedBranchItem.repoId,
      PATH_BRANCH,
      newSelectedBranchItem.branchId,
      PATH_ENV,
      this.nav.envId
    ];

    this.sessionBundleQuery.reset();
    this.sessionEventsQuery.reset();

    if (urlParts[11] === PATH_BUILDER) {
      let uiState = this.uiQuery.getValue();

      let isChangeView =
        uiState.builderLeft === 'ChangesToCommit' ||
        uiState.builderLeft === 'ChangesToPush';

      let navArray = [...baseNavArray, PATH_BUILDER];
      let queryParams: Record<string, any> = {
        left: uiState.builderLeft,
        right: uiState.builderRight
      };

      let isTargetSession = newSelectedBranchItem.repoType === 'session';

      let isSourceSession = this.nav.repoType === 'session';

      let isFileSelected =
        urlParts[12] === PATH_FILE && isDefined(this.file.fileId);

      if (isChangeView) {
        navArray.push(PATH_SELECT_FILE);
      } else if (isFileSelected) {
        navArray.push(PATH_FILE);
        navArray.push(this.file.fileId);
      } else if (isTargetSession) {
        let currentSession = this.sessionQuery.getValue();

        if (currentSession?.sessionId) {
          this.uiQuery.updatePart({ showContent: false });
        }

        navArray.push(PATH_SELECT_FILE);
      } else if (isSourceSession) {
        navArray.push(PATH_SELECT_FILE);
      } else {
        navArray.push(urlParts[12] || PATH_SELECT_FILE);
      }

      this.router.navigate(navArray, { queryParams });
    } else {
      let uiState = this.uiQuery.getValue();

      let pDashboardLink = uiState.projectDashboardLinks.find(
        link => link.projectId === this.selectedProjectId
      );
      let pModelLink = uiState.projectModelLinks.find(
        link => link.projectId === this.selectedProjectId
      );
      let pChartLink = uiState.projectChartLinks.find(
        link => link.projectId === this.selectedProjectId
      );
      let pReportLink = uiState.projectReportLinks.find(
        link => link.projectId === this.selectedProjectId
      );

      let navArray = checkNavMain({
        urlParts: urlParts,
        navArray: baseNavArray,
        lastDashboardId: pDashboardLink?.dashboardId,
        lastModelId: pModelLink?.modelId,
        lastChartId: pChartLink?.chartId,
        lastReportId: pReportLink?.reportId,
        fileId: this.file.fileId
      });

      this.router.navigate(navArray);
    }
  }

  makeBranchItem(item: {
    branchId: string;
    validationStatus?: BranchValidationStatus;
    repoId: string;
    repoType: RepoType;
    alias: string;
    userId: string;
  }): BranchPickerItem {
    let extraId = makeBranchExtraId({
      branchId: item.branchId,
      repoType: item.repoType,
      userId: item.userId
    });

    let extraName = makeBranchExtraName({
      branchId: item.branchId,
      repoType: item.repoType,
      alias: item.alias
    });

    let repositoryLabel: string =
      item.repoType === 'dev' ? `dev-${item.alias}` : item.repoType;

    let branchItem: BranchPickerItem = {
      pickerLabel: `${repositoryLabel} / ${item.branchId}`,
      validationStatus: item.validationStatus,
      branchId: item.branchId,
      repoId: item.repoId,
      repoType: item.repoType,
      extraId: extraId,
      extraName: extraName
    };

    return branchItem;
  }
}
