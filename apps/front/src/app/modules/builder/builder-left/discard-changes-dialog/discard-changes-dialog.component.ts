import { Component } from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import type { ToBackendRevertRepoToLastCommitRequest } from '#common/types/backend/routes/repos/revert-repo-to-last-commit/revert-repo-to-last-commit-request';
import type { FileStatus } from '#common/types/disk/parts/file/file-status';
import { FileQuery } from '#front/app/queries/file.query';
import { NavQuery } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { StructQuery } from '#front/app/queries/struct.query';
import type { ApiService } from '#front/app/services/api.service';
import { FileService } from '#front/app/services/file.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type DiscardChangesDialogData = {
  apiService: ApiService;
  projectId: string;
  repoId: string;
  branchId: string;
  envId: string;
  fileId: string;
  filePath: string;
  status: FileStatus;
};

@Component({
  selector: 'm-discard-changes-dialog',
  templateUrl: './discard-changes-dialog.component.html',
  standalone: true
})
export class DiscardChangesDialogComponent {
  constructor(
    public ref: DialogRef<DiscardChangesDialogData>,
    private spinnerService: SpinnerService,
    private repoQuery: RepoQuery,
    private navigateService: NavigateService,
    private fileQuery: FileQuery,
    private fileService: FileService,
    private navQuery: NavQuery,
    private structQuery: StructQuery
  ) {}

  discard(): void {
    let { apiService, projectId, repoId, branchId, envId, fileId, filePath } =
      this.ref.data;

    this.ref.close();

    let payload: ToBackendRevertRepoToLastCommitRequest['input'] = {
      projectId: projectId,
      repoId: repoId,
      branchId: branchId,
      envId: envId,
      target: { type: 'file', filePath: filePath }
    };

    apiService
      .req({
        route: 'api/ToBackendRevertRepoToLastCommit',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let { repo, struct, needValidate } = resp.output;

          this.repoQuery.update(repo);
          this.structQuery.update(struct);
          this.navQuery.updatePart({ needValidate: needValidate });

          this.fileService.refreshSecondFile();

          if (this.fileQuery.getValue().fileId === fileId) {
            void this.navigateService.navigateToBuilder({
              isClosingMainFile: true,
              left:
                repo.changesToPush.length > 0
                  ? 'ChangesToPush'
                  : 'ChangesToCommit'
            });
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }
}
