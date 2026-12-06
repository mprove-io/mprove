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
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import type { ToBackendMergeRepoOutput } from '#common/types/backend/routes/repos/merge-repo/merge-repo-output';
import type { ToBackendMergeRepoRequest } from '#common/types/backend/routes/repos/merge-repo/merge-repo-request';
import type { BranchItem } from '#common/types/front/repo/branch-item';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { NavQuery } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { ApiService } from '#front/app/services/api.service';
import { FileService } from '#front/app/services/file.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type MergeBranchDialogData = {
  apiService: ApiService;
  fileService: FileService;
  projectId: string;
  repoId: string;
  fileId: string;
  currentBranchId: string;
  currentBranchExtraName: string;
  sourceBranchExtraId: string;
  envId: string;
  branchesList: BranchItem[];
};

@Component({
  selector: 'm-merge-branch-dialog',
  templateUrl: './merge-branch-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, ReactiveFormsModule, SharedModule]
})
export class MergeBranchDialogComponent implements OnInit {
  @ViewChild('mergeBranchSelect', { static: false })
  mergeBranchSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.mergeBranchSelectElement?.close();
  }

  mergeForm: FormGroup<{
    branch: FormControl<string>;
  }>;

  branchesList: BranchItem[] = this.ref.data.branchesList.filter(
    (x: BranchItem) => x.repoType !== 'session'
  );

  selectedBranchItem: BranchItem = undefined;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<MergeBranchDialogData>,
    private fb: FormBuilder,
    private repoQuery: RepoQuery,
    private navigateService: NavigateService,
    private navQuery: NavQuery,
    private structQuery: StructQuery,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.branchesList = this.branchesList.filter(
      x => x.extraName !== this.ref.data.currentBranchExtraName
    );

    this.selectedBranchItem = this.branchesList.find(
      branch => branch.extraId === this.ref.data.sourceBranchExtraId
    );

    this.mergeForm = this.fb.group({
      branch: this.fb.control<string>(this.selectedBranchItem?.extraId, [
        Validators.required
      ])
    });

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  merge() {
    this.mergeForm.markAllAsTouched();

    if (!this.mergeForm.valid) {
      return;
    }

    this.ref.close();

    let isTheirBranchRemote = this.selectedBranchItem.repoType === 'production';

    let payload: ToBackendMergeRepoRequest['input'] = {
      projectId: this.ref.data.projectId,
      repoId: this.ref.data.repoId,
      branchId: this.ref.data.currentBranchId,
      envId: this.ref.data.envId,
      theirBranchId: this.selectedBranchItem.branchId,
      isTheirBranchRemote: isTheirBranchRemote
    };

    let apiService: ApiService = this.ref.data.apiService;
    let fileService: FileService = this.ref.data.fileService;

    apiService
      .req({
        route: 'api/ToBackendMergeRepo',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendMergeRepoOutput = resp.output;

          this.repoQuery.update(output.repo);
          this.structQuery.update(output.struct);
          this.navQuery.updatePart({
            needValidate: output.needValidate
          });

          this.navigateService.navigateToBuilder();
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  branchChange(branchItem: any) {
    this.selectedBranchItem = this.branchesList.find(
      x => x.extraId === (branchItem as BranchItem).extraId
    );

    this.cd.detectChanges();
  }

  cancel() {
    this.ref.close();
  }
}
