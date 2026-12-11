import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit,
  ViewChild
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { DialogRef } from '@ngneat/dialog';
import { TippyDirective } from '@ngneat/helipopper';
import { take, tap } from 'rxjs/operators';
import {
  PATH_BRANCH,
  PATH_BUILDER,
  PATH_ENV,
  PATH_ORG,
  PATH_PROJECT,
  PATH_REPO,
  PROD_REPO_ID
} from '#common/constants/top';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ToBackendCreateBranchRequest } from '#common/types/backend/routes/branches/create-branch/create-branch-request';
import type { ToBackendGetDevRepoStatusOutput } from '#common/types/backend/routes/repos/get-dev-repo-status/get-dev-repo-status-output';
import type { RepoType } from '#common/types/disk/parts/repo/repo-type';
import type { BranchItem } from '#common/types/front/repo/branch-item';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { NavQuery } from '#front/app/queries/nav.query';
import { UserQuery, UserState } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type CreateBranchDialogData = {
  apiService: ApiService;
  orgId: string;
  projectId: string;
  branchesList: BranchItem[];
  devRepo?: ToBackendGetDevRepoStatusOutput;
  selectedBranchItem: BranchItem;
};

@Component({
  selector: 'm-create-branch-dialog',
  templateUrl: './create-branch-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, ReactiveFormsModule, SharedModule, TippyDirective]
})
export class CreateBranchDialogComponent implements OnInit {
  @ViewChild('createBranchSelect', { static: false })
  createBranchSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.createBranchSelectElement?.close();
  }

  createBranchForm: FormGroup<{
    branchId: FormControl<string>;
    fromBranch: FormControl<string>;
  }>;

  user: UserState;
  user$ = this.userQuery.select().pipe(
    tap(x => {
      this.user = x;
      this.cd.detectChanges();
    }),
    take(1)
  );

  readonly isDevRepoDirty =
    this.ref.data.devRepo?.repoStatus === 'NeedCommit' ||
    this.ref.data.devRepo?.changesToCommitCount > 0 ||
    this.ref.data.devRepo?.conflictCount > 0;

  readonly isDevRepoDisabled =
    isUndefined(this.ref.data.devRepo?.repoStatus) || this.isDevRepoDirty;

  branchesList: BranchItem[] = [];

  targetRepoType: RepoType;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<CreateBranchDialogData>,
    private fb: FormBuilder,
    private router: Router,
    private userQuery: UserQuery,
    private cd: ChangeDetectorRef,
    private navQuery: NavQuery
  ) {}

  ngOnInit() {
    let branchId: string;

    this.createBranchForm = this.fb.group({
      branchId: this.fb.control<string>(branchId, [Validators.maxLength(255)]),
      fromBranch: this.fb.control<string>(undefined, [Validators.required])
    });

    this.selectRepo({
      repoType:
        this.ref.data.selectedBranchItem?.repoType === 'dev' &&
        !this.isDevRepoDisabled
          ? 'dev'
          : 'production'
    });

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  selectRepo(item: { repoType: RepoType }): void {
    let { repoType } = item;

    if (repoType === this.targetRepoType) {
      return;
    }

    this.targetRepoType = repoType;

    this.branchesList = this.ref.data.branchesList.filter(
      branch => branch.repoType === repoType
    );

    let sourceBranch: BranchItem =
      this.branchesList.find(
        branch => branch.extraId === this.ref.data.selectedBranchItem?.extraId
      ) ?? this.branchesList[0];

    this.createBranchForm.controls.fromBranch.setValue(sourceBranch?.extraId);
  }

  create() {
    this.createBranchForm.markAllAsTouched();

    if (
      !this.createBranchForm.valid ||
      this.targetRepoType === 'session' ||
      (this.targetRepoType === 'dev' && this.isDevRepoDisabled)
    ) {
      return;
    }

    let sourceBranch: BranchItem = this.branchesList.find(
      branch => branch.extraId === this.createBranchForm.value.fromBranch
    );

    if (isUndefined(sourceBranch)) {
      return;
    }

    this.ref.close();

    let userId;
    this.userQuery.userId$
      .pipe(
        tap(x => (userId = x)),
        take(1)
      )
      .subscribe();

    let repoId = this.targetRepoType === 'production' ? PROD_REPO_ID : userId;

    let payload: ToBackendCreateBranchRequest['input'] = {
      projectId: this.ref.data.projectId,
      newBranchId: this.createBranchForm.value.branchId,
      fromBranchId: sourceBranch.branchId,
      repoId: repoId
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendCreateBranch',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          this.router.navigate([
            PATH_ORG,
            this.ref.data.orgId,
            PATH_PROJECT,
            this.ref.data.projectId,
            PATH_REPO,
            repoId,
            PATH_BRANCH,
            this.createBranchForm.value.branchId,
            PATH_ENV,
            this.navQuery.getValue().envId,
            PATH_BUILDER
          ]);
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
