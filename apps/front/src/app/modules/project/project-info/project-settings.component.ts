import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { finalize, take, tap } from 'rxjs/operators';
import { PROJECT_SETTINGS_PAGE_TITLE } from '#common/constants/page-titles';

import type { Project } from '#common/types/backend/parts/project/project';
import type { ToBackendSetProjectSandboxProviderOutput } from '#common/types/backend/routes/projects/set-project-sandbox-provider/set-project-sandbox-provider-output';
import type { ToBackendSetProjectSandboxProviderRequest } from '#common/types/backend/routes/projects/set-project-sandbox-provider/set-project-sandbox-provider-request';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery } from '#front/app/queries/nav.query';
import { ProjectQuery } from '#front/app/queries/project.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { SpinnerService } from '#front/app/services/spinner.service';

@Component({
  standalone: false,
  selector: 'm-project-settings',
  templateUrl: './project-settings.component.html'
})
export class ProjectSettingsComponent implements OnInit {
  pageTitle = PROJECT_SETTINGS_PAGE_TITLE;

  project: Project;
  project$ = this.projectQuery.select().pipe(
    tap(x => {
      this.project = x;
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

  isGitUrlVisible = false;
  isPublicKeyVisible = false;
  isPendingAutoPullEnabled?: boolean;

  constructor(
    private projectQuery: ProjectQuery,
    private memberQuery: MemberQuery,
    private navQuery: NavQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private spinnerService: SpinnerService,
    private cd: ChangeDetectorRef,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);
  }

  toggleShowGitUrl() {
    this.isGitUrlVisible = !this.isGitUrlVisible;
  }

  toggleShowPublicKey() {
    this.isPublicKeyVisible = !this.isPublicKeyVisible;
  }

  setAutoPull(item: { isEnabled: boolean }): void {
    let { isEnabled } = item;

    this.isPendingAutoPullEnabled = isEnabled;

    this.apiService
      .req({
        route: 'api/ToBackendSetProjectInfo',
        payload: {
          projectId: this.project.projectId,
          isAutoPullEnabled: isEnabled
        }
      })
      .pipe(
        take(1),
        finalize(() => {
          this.isPendingAutoPullEnabled = undefined;

          this.cd.markForCheck();
        }),
        this.spinnerService.appTrack()
      )
      .subscribe(resp => {
        if (
          resp.type === 'Success' &&
          resp.output.project.projectId === this.project.projectId
        ) {
          this.projectQuery.update(resp.output.project);
        }
      });
  }

  deleteProject() {
    this.myDialogService.showDeleteProject({
      apiService: this.apiService,
      projectId: this.project.projectId,
      projectName: this.project.name
    });
  }

  editName() {
    this.myDialogService.showEditProjectName({
      apiService: this.apiService,
      projectId: this.project.projectId,
      projectName: this.project.name
    });
  }

  editE2bApiKey(): void {
    this.myDialogService.showEditSandboxProvider({
      apiService: this.apiService,
      projectId: this.project.projectId
    });
  }

  deleteE2bApiKey(): void {
    let payload: ToBackendSetProjectSandboxProviderRequest['input'] = {
      projectId: this.project.projectId,
      e2bApiKey: ''
    };

    this.apiService
      .req({
        route: 'api/ToBackendSetProjectSandboxProvider',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendSetProjectSandboxProviderOutput = resp.output;

          this.projectQuery.update(output.project);
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }
}
