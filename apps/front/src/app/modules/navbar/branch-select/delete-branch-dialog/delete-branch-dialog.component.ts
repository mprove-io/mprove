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
import type { ToBackendDeleteBranchRequest } from '#common/types/backend/routes/branches/delete-branch/delete-branch-request';
import type { RepoType } from '#common/types/disk/parts/repo/repo-type';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import { ApiService } from '#front/app/services/api.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type DeleteBranchDialogData = {
  apiService: ApiService;
  projectId: string;
  branchId: string;
  defaultBranch: string;
  repoId: string;
  repoType: RepoType;
  alias: string;
};

@Component({
  selector: 'm-delete-branch-dialog',
  templateUrl: './delete-branch-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule]
})
export class DeleteBranchDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  repoName =
    this.ref.data.repoType === 'production'
      ? PROD_REPO_ID
      : this.ref.data.repoType === 'dev'
        ? this.ref.data.alias
        : 'unknown';

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<DeleteBranchDialogData>,
    private navQuery: NavQuery,
    private navigateService: NavigateService
  ) {}

  ngOnInit(): void {
    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  delete() {
    this.ref.close();

    let payload: ToBackendDeleteBranchRequest['input'] = {
      projectId: this.ref.data.projectId,
      repoId: this.ref.data.repoId,
      branchId: this.ref.data.branchId
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendDeleteBranch',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let nav: NavState = this.navQuery.getValue();

          if (
            nav.projectId !== payload.projectId ||
            nav.repoId !== payload.repoId ||
            nav.branchId !== payload.branchId
          ) {
            return;
          }

          void this.navigateService.navigateAfterBranchDeletion({
            repoId: payload.repoId,
            branchId: this.ref.data.defaultBranch
          });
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
