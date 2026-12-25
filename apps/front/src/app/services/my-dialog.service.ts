import { Injectable } from '@angular/core';
import { type DialogRef, DialogService } from '@ngneat/dialog';
import type { Observable } from 'rxjs';
import { SPECIAL_ERROR } from '#common/constants/top-front';
import type { ErrorData } from '#common/types/front/ui/error-data';
import { EmailConfirmedDialogComponent } from '../modules/auth/main/03-confirm-email/email-confirmed-dialog/email-confirmed-dialog.component';
import {
  DiscardChangesDialogComponent,
  type DiscardChangesDialogData
} from '../modules/builder/builder-left/discard-changes-dialog/discard-changes-dialog.component';
import {
  DeleteFileDialogComponent,
  DeleteFileDialogData
} from '../modules/builder/builder-left/file-options/delete-file-dialog/delete-file-dialog.component';
import {
  RenameFileDialogComponent,
  RenameFileDialogData
} from '../modules/builder/builder-left/file-options/rename-file-dialog/rename-file-dialog.component';
import {
  CreateFileDialogComponent,
  CreateFileDialogData
} from '../modules/builder/builder-left/folder-options/create-file-dialog/create-file-dialog.component';
import {
  CreateFolderDialogComponent,
  CreateFolderDialogData
} from '../modules/builder/builder-left/folder-options/create-folder-dialog/create-folder-dialog.component';
import {
  DeleteFolderDialogComponent,
  DeleteFolderDialogData
} from '../modules/builder/builder-left/folder-options/delete-folder-dialog/delete-folder-dialog.component';
import {
  NewFileDialogComponent,
  NewFileDialogData
} from '../modules/builder/builder-left/folder-options/new-file-dialog/new-file-dialog.component';
import {
  RenameFolderDialogComponent,
  RenameFolderDialogData
} from '../modules/builder/builder-left/folder-options/rename-folder-dialog/rename-folder-dialog.component';
import {
  CacheColumnFromSampleDialogComponent,
  CacheColumnFromSampleDialogData
} from '../modules/builder/builder-right/schemas/cache-column-from-sample-dialog/cache-column-from-sample-dialog.component';
import {
  SampleDialogComponent,
  SampleDialogData
} from '../modules/builder/builder-right/schemas/sample-dialog/sample-dialog.component';
import {
  SchemaGraphDialogComponent,
  SchemaGraphDialogData
} from '../modules/builder/builder-right/schemas/schema-graph-dialog/schema-graph-dialog.component';
import {
  ViewCachedUniqueValuesDialogComponent,
  ViewCachedUniqueValuesDialogData
} from '../modules/builder/builder-right/schemas/view-cached-unique-values-dialog/view-cached-unique-values-dialog.component';
import {
  CommitDialogComponent,
  CommitDialogDialogData
} from '../modules/builder/commit-dialog/commit-dialog.component';
import {
  MalloyCompilationLogDialogComponent,
  type MalloyCompilationLogDialogData
} from '../modules/builder/malloy-compilation-log-dialog/malloy-compilation-log-dialog.component';
import {
  MalloyModelsDialogComponent,
  MalloyModelsDialogData
} from '../modules/builder/malloy-models-dialog/malloy-models-dialog.component';
import {
  MergeStatusDialogComponent,
  type MergeStatusDialogData
} from '../modules/builder/merge-status-dialog/merge-status-dialog.component';
import {
  DeleteSessionDialogComponent,
  DeleteSessionDialogData
} from '../modules/chat/delete-session-dialog/delete-session-dialog.component';
import {
  EditSessionTitleDialogComponent,
  EditSessionTitleDialogData
} from '../modules/chat/edit-session-title-dialog/edit-session-title-dialog.component';
import {
  FileDiffsDialogComponent,
  FileDiffsDialogData
} from '../modules/chat/file-diffs-dialog/file-diffs-dialog.component';
import {
  ToolOutputDialogComponent,
  ToolOutputDialogData
} from '../modules/chat/tool-output-dialog/tool-output-dialog.component';
import {
  CreateDashboardDialogComponent,
  CreateDashboardDialogData
} from '../modules/dashboards/create-dashboard-dialog/create-dashboard-dialog.component';
import {
  DashboardAddFilterDialogComponent,
  DashboardAddFilterDialogData
} from '../modules/dashboards/dashboard-add-filter-dialog/dashboard-add-filter-dialog.component';
import {
  DashboardAddTileDialogComponent,
  DashboardAddTileDialogData
} from '../modules/dashboards/dashboard-add-tile-dialog/dashboard-add-tile-dialog.component';
import {
  ChartsAddColumnFieldDialogComponent,
  ChartsAddColumnFieldDialogData
} from '../modules/models/charts-add-column-field-dialog/charts-add-column-field-dialog.component';
import {
  ChartsAddFilterDialogComponent,
  ChartsAddFilterDialogData
} from '../modules/models/charts-add-filter-dialog/charts-add-filter-dialog.component';
import {
  ChartsReplaceColumnFieldDialogComponent,
  ChartsReplaceColumnFieldDialogData
} from '../modules/models/charts-replace-column-field-dialog/charts-replace-column-field-dialog.component';
import {
  type EditChartValue,
  EditChartValueDialogComponent
} from '../modules/models/edit-chart-value-dialog/edit-chart-value-dialog.component';
import {
  CreateBranchDialogComponent,
  CreateBranchDialogData
} from '../modules/navbar/branch-select/create-branch-dialog/create-branch-dialog.component';
import {
  DeleteBranchDialogComponent,
  DeleteBranchDialogData
} from '../modules/navbar/branch-select/delete-branch-dialog/delete-branch-dialog.component';
import {
  MergeBranchDialogComponent,
  MergeBranchDialogData
} from '../modules/navbar/branch-select/merge-branch-dialog/merge-branch-dialog.component';
import {
  CreateOrgDialogComponent,
  CreateOrgDialogData
} from '../modules/navbar/org-select/create-org-dialog/create-org-dialog.component';
import {
  CreateProjectDialogComponent,
  CreateProjectDialogData
} from '../modules/navbar/project-select/create-project-dialog/create-project-dialog.component';
import {
  SelectedGivensDialogComponent,
  type SelectedGivensDialogData
} from '../modules/navbar/selected-givens-dialog/selected-givens-dialog.component';
import {
  DeleteOrgDialogComponent,
  DeleteOrgDialogData
} from '../modules/org/org-account/delete-org-dialog/delete-org-dialog.component';
import {
  EditOrgNameDialogComponent,
  EditOrgNameDialogData
} from '../modules/org/org-account/edit-org-name-dialog/edit-org-name-dialog.component';
import {
  EditOrgOwnerDialogComponent,
  EditOrgOwnerDialogData
} from '../modules/org/org-account/edit-org-owner-dialog/edit-org-owner-dialog.component';
import {
  DeleteUserDialogComponent,
  DeleteUserDialogData
} from '../modules/profile/delete-user-dialog/delete-user-dialog.component';
import {
  EditNameDialogComponent,
  EditNameDialogData
} from '../modules/profile/edit-name-dialog/edit-name-dialog.component';
import {
  EditPhotoDialogComponent,
  EditPhotoDialogData
} from '../modules/profile/edit-photo-dialog/edit-photo-dialog.component';
import {
  SetCodexAuthDialogComponent,
  SetCodexAuthDialogData
} from '../modules/profile/set-codex-auth-dialog/set-codex-auth-dialog.component';
import {
  ShowKeyDialogComponent,
  ShowKeyDialogData
} from '../modules/profile/show-key-dialog/show-key-dialog.component';
import {
  AddConnectionDialogComponent,
  AddConnectionDialogData
} from '../modules/project/project-connections/add-connection-dialog/add-connection-dialog.component';
import {
  DeleteConnectionDialogComponent,
  DeleteConnectionDialogData
} from '../modules/project/project-connections/delete-connection-dialog/delete-connection-dialog.component';
import {
  EditConnectionDialogComponent,
  EditConnectionDialogData
} from '../modules/project/project-connections/edit-connection-dialog/edit-connection-dialog.component';
import {
  AddEnvUserDialogComponent,
  AddEnvUserDialogData
} from '../modules/project/project-environments/add-env-user-dialog/add-env-user-dialog.component';
import {
  AddEnvironmentDialogComponent,
  AddEnvironmentDialogData
} from '../modules/project/project-environments/add-environment-dialog/add-environment-dialog.component';
import {
  AddEvDialogComponent,
  AddEvDialogData
} from '../modules/project/project-environments/add-ev-dialog/add-ev-dialog.component';
import {
  DeleteEnvironmentDialogComponent,
  DeleteEnvironmentDialogData
} from '../modules/project/project-environments/delete-environment-dialog/delete-environment-dialog.component';
import {
  DeleteEvDialogComponent,
  DeleteEvDialogData
} from '../modules/project/project-environments/delete-ev-dialog/delete-ev-dialog.component';
import {
  EditEvDialogComponent,
  EditEvDialogData
} from '../modules/project/project-environments/edit-ev-dialog/edit-ev-dialog.component';
import {
  AddGivenDialogComponent,
  AddGivenDialogData
} from '../modules/project/project-givens/add-given-dialog/add-given-dialog.component';
import {
  DeleteGivenDialogComponent,
  DeleteGivenDialogData
} from '../modules/project/project-givens/delete-given-dialog/delete-given-dialog.component';
import {
  EditGivenDialogComponent,
  EditGivenDialogData
} from '../modules/project/project-givens/edit-given-dialog/edit-given-dialog.component';
import {
  DeleteProjectDialogComponent,
  DeleteProjectDialogData
} from '../modules/project/project-info/delete-project-dialog/delete-project-dialog.component';
import {
  EditProjectNameDialogComponent,
  EditProjectNameDialogData
} from '../modules/project/project-info/edit-project-name-dialog/edit-project-name-dialog.component';
import {
  AddLlmModelDialogComponent,
  AddLlmModelDialogData
} from '../modules/project/project-providers/add-llm-model-dialog/add-llm-model-dialog.component';
import {
  AddProviderDialogComponent,
  AddProviderDialogData
} from '../modules/project/project-providers/add-provider-dialog/add-provider-dialog.component';
import {
  DeleteLlmModelDialogComponent,
  DeleteLlmModelDialogData
} from '../modules/project/project-providers/delete-llm-model-dialog/delete-llm-model-dialog.component';
import {
  DeleteProviderDialogComponent,
  DeleteProviderDialogData
} from '../modules/project/project-providers/delete-provider-dialog/delete-provider-dialog.component';
import {
  EditLlmModelDialogComponent,
  EditLlmModelDialogData
} from '../modules/project/project-providers/edit-llm-model-dialog/edit-llm-model-dialog.component';
import {
  EditProviderDialogComponent,
  EditProviderDialogData
} from '../modules/project/project-providers/edit-provider-dialog/edit-provider-dialog.component';
import {
  AddProjectRoleDialogComponent,
  type AddProjectRoleDialogData
} from '../modules/project/project-roles/add-project-role-dialog/add-project-role-dialog.component';
import {
  AddRoleGivenDialogComponent,
  type AddRoleGivenDialogData
} from '../modules/project/project-roles/add-role-given-dialog/add-role-given-dialog.component';
import {
  DeleteProjectRoleDialogComponent,
  type DeleteProjectRoleDialogData
} from '../modules/project/project-roles/delete-project-role-dialog/delete-project-role-dialog.component';
import {
  EditRoleGivenDialogComponent,
  type EditRoleGivenDialogData
} from '../modules/project/project-roles/edit-role-given-dialog/edit-role-given-dialog.component';
import {
  EditSandboxProviderDialogComponent,
  type EditSandboxProviderDialogData
} from '../modules/project/project-sandbox-provider/edit-sandbox-provider-dialog/edit-sandbox-provider-dialog.component';
import {
  GetMemberGivensDialogComponent,
  type GetMemberGivensDialogData
} from '../modules/project/project-users/get-member-givens-dialog/get-member-givens-dialog.component';
import {
  InviteMemberDialogComponent,
  InviteMemberDialogData
} from '../modules/project/project-users/invite-member-dialog/invite-member-dialog.component';
import {
  RemoveMemberDialogComponent,
  RemoveMemberDialogData
} from '../modules/project/project-users/remove-member-dialog/remove-member-dialog.component';
import {
  DeleteReportDialogComponent,
  DeleteReportDialogData
} from '../modules/reports/delete-report-dialog/delete-report-dialog.component';
import {
  ReportAddFilterDialogComponent,
  ReportAddFilterDialogData
} from '../modules/reports/report-add-filter-dialog/report-add-filter-dialog.component';
import {
  ReportAddRowDialogComponent,
  ReportAddRowDialogData
} from '../modules/reports/report-add-row-dialog/report-add-row-dialog.component';
import {
  RowAddFilterDialogComponent,
  RowAddFilterDialogData
} from '../modules/reports/row-add-filter-dialog/row-add-filter-dialog.component';
import {
  ChartDialogComponent,
  ChartDialogData
} from '../modules/shared/chart-dialog/chart-dialog.component';
import {
  ChartFormulaDialogComponent,
  ChartFormulaDialogData
} from '../modules/shared/chart-formula-dialog/chart-formula-dialog.component';
import {
  ChartSaveAsDialogComponent,
  ChartSaveAsDialogData
} from '../modules/shared/chart-save-as-dialog/chart-save-as-dialog.component';
import {
  DashboardEditListenersDialogComponent,
  DashboardEditListenersDialogData
} from '../modules/shared/dashboard-edit-listeners-dialog/dashboard-edit-listeners-dialog.component';
import {
  DashboardSaveAsDialogComponent,
  DashboardSaveAsDialogData
} from '../modules/shared/dashboard-save-as-dialog/dashboard-save-as-dialog.component';
import {
  DeleteChartDialogComponent,
  DeleteChartDialogData
} from '../modules/shared/delete-chart-dialog/delete-chart-dialog.component';
import {
  DeleteDashboardDialogComponent,
  DeleteDashboardDialogData
} from '../modules/shared/delete-dashboard-dialog/delete-dashboard-dialog.component';
import {
  EditChartInfoDialogComponent,
  EditChartInfoDialogData
} from '../modules/shared/edit-chart-info-dialog/edit-chart-info-dialog.component';
import {
  EditDashboardInfoDialogComponent,
  EditDashboardInfoDialogData
} from '../modules/shared/edit-dashboard-info-dialog/edit-dashboard-info-dialog.component';
import {
  EditReportInfoDialogComponent,
  EditReportInfoDialogData
} from '../modules/shared/edit-report-info-dialog/edit-report-info-dialog.component';
import {
  PhotoDialogComponent,
  PhotoDialogData
} from '../modules/shared/photo-dialog/photo-dialog.component';
import {
  ReportEditListenersDialogComponent,
  ReportEditListenersDialogData
} from '../modules/shared/report-edit-listeners-dialog/report-edit-listeners-dialog.component';
import {
  ReportSaveAsDialogComponent,
  ReportSaveAsDialogData
} from '../modules/shared/report-save-as-dialog/report-save-as-dialog.component';
import {
  ErrorDialogComponent,
  errorDialogWidth
} from '../modules/special/error-dialog/error-dialog.component';

export type ErrorDialogData = {
  errorData: ErrorData;
  isThrow: boolean;
};

const compactFormDialogWidth = 'min(100%, 560px)';

const fileTreeDialogWidth = 'min(100%, 420px)';

const fieldDialogSize = {
  width: 'max-content',
  minWidth: 'min(500px, 90vw, 100%)',
  maxWidth: 'min(900px, 90vw, 100%)'
};

const editListenersDialogSize = {
  width: 'max-content',
  minWidth: compactFormDialogWidth,
  maxWidth: 'min(90vw, 100%)'
};

@Injectable({ providedIn: 'root' })
export class MyDialogService {
  constructor(private dialogService: DialogService) {}

  showError(item: ErrorDialogData): void {
    let { errorData, isThrow } = item;

    if (this.dialogService.dialogs.length < 2) {
      this.dialogService.open(ErrorDialogComponent, {
        enableClose: false,
        closeButton: false,
        data: errorData,
        width: errorDialogWidth
      });
    }

    if (isThrow === true) {
      throw new Error(SPECIAL_ERROR);
    }
  }

  showMergeStatus(item: { reason: MergeStatusDialogData['reason'] }): void {
    let { reason } = item;

    this.dialogService.open(MergeStatusDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: { reason: reason },
      width: compactFormDialogWidth
    });
  }

  showMalloyCompilationLog(item: MalloyCompilationLogDialogData): void {
    let { message } = item;

    this.dialogService.open(MalloyCompilationLogDialogComponent, {
      enableClose: { escape: true, backdrop: false },
      closeButton: false,
      data: { message: message },
      width: 'fit-content',
      maxWidth: '90vw'
    });
  }

  showEmailConfirmed(): void {
    this.dialogService.open(EmailConfirmedDialogComponent, {
      enableClose: false,
      closeButton: false,
      width: 360
    });
  }

  showPhoto(item: PhotoDialogData): void {
    this.dialogService.open(PhotoDialogComponent, {
      enableClose: false,
      data: item,
      width: 200,
      height: 200
    });
  }

  showEditPhoto(item: EditPhotoDialogData): void {
    this.dialogService.open(EditPhotoDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showEditName(item: EditNameDialogData): void {
    this.dialogService.open(EditNameDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showGeneratedApiKey(item: ShowKeyDialogData): void {
    this.dialogService.open(ShowKeyDialogComponent, {
      enableClose: false,
      data: item,
      width: 'min(100%, 640px)'
    });
  }

  showSetCodexAuth(item: SetCodexAuthDialogData): void {
    this.dialogService.open(SetCodexAuthDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 600
    });
  }

  showDeleteUser(item: DeleteUserDialogData): void {
    this.dialogService.open(DeleteUserDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showCreateOrg(item: CreateOrgDialogData): void {
    this.dialogService.open(CreateOrgDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showCreateProject(item: CreateProjectDialogData): void {
    this.dialogService.open(CreateProjectDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 640px)'
    });
  }

  showSelectedGivens(item: SelectedGivensDialogData): void {
    this.dialogService.open(SelectedGivensDialogComponent, {
      enableClose: true,
      data: item,
      width: 'max-content',
      maxWidth: 'min(1100px, 100%)'
    });
  }

  showCreateBranch(item: CreateBranchDialogData): void {
    this.dialogService.open(CreateBranchDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'fit-content',
      minWidth: compactFormDialogWidth,
      maxWidth: 'min(960px, 100%)'
    });
  }

  showChart(item: ChartDialogData): void {
    this.dialogService.open(ChartDialogComponent, {
      enableClose: false,
      data: item,
      width: '66vw',
      height: item.showNav === true ? '87vh' : '77vh'
    });
  }

  showChartAddFilter(item: ChartsAddFilterDialogData): void {
    this.dialogService.open(ChartsAddFilterDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showRowAddFilter(item: RowAddFilterDialogData): void {
    this.dialogService.open(RowAddFilterDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showAddColumnField(item: ChartsAddColumnFieldDialogData): void {
    this.dialogService.open(ChartsAddColumnFieldDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showReplaceColumnField(item: ChartsReplaceColumnFieldDialogData): void {
    this.dialogService.open(ChartsReplaceColumnFieldDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showChartFormula(item: ChartFormulaDialogData): void {
    this.dialogService.open(ChartFormulaDialogComponent, {
      enableClose: false,
      data: item,
      width: '66vw',
      height: '60vh'
    });
  }

  showChartSaveAs(item: ChartSaveAsDialogData): void {
    this.dialogService.open(ChartSaveAsDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 700
    });
  }

  showDashboardSaveAs(item: DashboardSaveAsDialogData): void {
    this.dialogService.open(DashboardSaveAsDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 700
    });
  }

  showReportSaveAs(item: ReportSaveAsDialogData): void {
    this.dialogService.open(ReportSaveAsDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 700
    });
  }

  showReportAddRow(item: ReportAddRowDialogData): void {
    this.dialogService.open(ReportAddRowDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showMalloyModels(item: MalloyModelsDialogData): void {
    this.dialogService.open(MalloyModelsDialogComponent, {
      enableClose: false,
      data: item,
      width: 640
    });
  }

  showDashboardAddTile(item: DashboardAddTileDialogData): void {
    this.dialogService.open(DashboardAddTileDialogComponent, {
      enableClose: false,
      data: item,
      width: 480
    });
  }

  showDashboardAddFilter(item: DashboardAddFilterDialogData): void {
    this.dialogService.open(DashboardAddFilterDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showReportAddFilter(item: ReportAddFilterDialogData): void {
    this.dialogService.open(ReportAddFilterDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...fieldDialogSize
    });
  }

  showDashboardEditListeners(item: DashboardEditListenersDialogData): void {
    this.dialogService.open(DashboardEditListenersDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...editListenersDialogSize
    });
  }

  showReportEditListeners(item: ReportEditListenersDialogData): void {
    this.dialogService.open(ReportEditListenersDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      ...editListenersDialogSize
    });
  }

  shoCreateDashboard(item: CreateDashboardDialogData): void {
    this.dialogService.open(CreateDashboardDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 700
    });
  }

  showEditChartInfo(item: EditChartInfoDialogData): void {
    this.dialogService.open(EditChartInfoDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showEditReportInfo(item: EditReportInfoDialogData): void {
    this.dialogService.open(EditReportInfoDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showEditDashboardInfo(item: EditDashboardInfoDialogData): void {
    this.dialogService.open(EditDashboardInfoDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showDeleteChart(item: DeleteChartDialogData): void {
    this.dialogService.open(DeleteChartDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showDeleteDashboard(item: DeleteDashboardDialogData): void {
    this.dialogService.open(DeleteDashboardDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showDeleteReport(item: DeleteReportDialogData): void {
    this.dialogService.open(DeleteReportDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showMergeBranch(item: MergeBranchDialogData): void {
    this.dialogService.open(MergeBranchDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'fit-content',
      minWidth: compactFormDialogWidth,
      maxWidth: 'min(960px, 100%)'
    });
  }

  showCommit(item: CommitDialogDialogData): void {
    this.dialogService.open(CommitDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showDeleteBranch(item: DeleteBranchDialogData): void {
    this.dialogService.open(DeleteBranchDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 900
    });
  }

  showEditOrgName(item: EditOrgNameDialogData): void {
    this.dialogService.open(EditOrgNameDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showEditOrgOwner(item: EditOrgOwnerDialogData): void {
    this.dialogService.open(EditOrgOwnerDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 600px)'
    });
  }

  showDeleteOrg(item: DeleteOrgDialogData): void {
    this.dialogService.open(DeleteOrgDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showEditProjectName(item: EditProjectNameDialogData): void {
    this.dialogService.open(EditProjectNameDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showEditSandboxProvider(item: EditSandboxProviderDialogData): void {
    this.dialogService.open(EditSandboxProviderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 640px)'
    });
  }

  showDeleteProject(item: DeleteProjectDialogData): void {
    this.dialogService.open(DeleteProjectDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showInviteMember(item: InviteMemberDialogData): void {
    this.dialogService.open(InviteMemberDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showRemoveMember(item: RemoveMemberDialogData): void {
    this.dialogService.open(RemoveMemberDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showGetMemberGivens(item: GetMemberGivensDialogData): void {
    this.dialogService.open(GetMemberGivensDialogComponent, {
      enableClose: true,
      data: item,
      width: 'max-content',
      maxWidth: 'min(1100px, 100%)'
    });
  }

  showAddConnection(item: AddConnectionDialogData): void {
    this.dialogService.open(AddConnectionDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showEditConnection(item: EditConnectionDialogData): void {
    this.dialogService.open(EditConnectionDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showDeleteConnection(item: DeleteConnectionDialogData): void {
    this.dialogService.open(DeleteConnectionDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showAddProvider(item: AddProviderDialogData): void {
    this.dialogService.open(AddProviderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showEditProvider(item: EditProviderDialogData): void {
    this.dialogService.open(EditProviderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showDeleteProvider(item: DeleteProviderDialogData): void {
    this.dialogService.open(DeleteProviderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showAddLlmModel(item: AddLlmModelDialogData): void {
    this.dialogService.open(AddLlmModelDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'fit-content',
      minWidth: compactFormDialogWidth,
      maxWidth: 'min(960px, 100%)'
    });
  }

  showEditLlmModel(item: EditLlmModelDialogData): void {
    this.dialogService.open(EditLlmModelDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'fit-content',
      maxWidth: 'min(960px, 100%)'
    });
  }

  showDeleteLlmModel(item: DeleteLlmModelDialogData): void {
    this.dialogService.open(DeleteLlmModelDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showViewCachedUniqueValues(item: ViewCachedUniqueValuesDialogData): void {
    this.dialogService.open(ViewCachedUniqueValuesDialogComponent, {
      enableClose: false,
      data: item,
      width: '66vw',
      height: '77vh'
    });
  }

  showCacheColumnFromSample(item: CacheColumnFromSampleDialogData): void {
    this.dialogService.open(CacheColumnFromSampleDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showAddEnvironment(item: AddEnvironmentDialogData): void {
    this.dialogService.open(AddEnvironmentDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showAddEnvUser(item: AddEnvUserDialogData): void {
    this.dialogService.open(AddEnvUserDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showAddEv(item: AddEvDialogData): void {
    this.dialogService.open(AddEvDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showEditEv(item: EditEvDialogData): void {
    this.dialogService.open(EditEvDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showDeleteEv(item: DeleteEvDialogData): void {
    this.dialogService.open(DeleteEvDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 800
    });
  }

  showDeleteEnvironment(item: DeleteEnvironmentDialogData): void {
    this.dialogService.open(DeleteEnvironmentDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showAddGiven(item: AddGivenDialogData): void {
    this.dialogService.open(AddGivenDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showEditGiven(item: EditGivenDialogData): void {
    this.dialogService.open(EditGivenDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showDeleteGiven(item: DeleteGivenDialogData): void {
    this.dialogService.open(DeleteGivenDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showAddProjectRole(item: AddProjectRoleDialogData): void {
    this.dialogService.open(AddProjectRoleDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showDeleteProjectRole(item: DeleteProjectRoleDialogData): void {
    this.dialogService.open(DeleteProjectRoleDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showAddRoleGiven(item: AddRoleGivenDialogData): void {
    this.dialogService.open(AddRoleGivenDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showEditRoleGiven(item: EditRoleGivenDialogData): void {
    this.dialogService.open(EditRoleGivenDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: compactFormDialogWidth
    });
  }

  showNewFile(item: NewFileDialogData): void {
    this.dialogService.open(NewFileDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: fileTreeDialogWidth
    });
  }

  showCreateFile(item: CreateFileDialogData): void {
    this.dialogService.open(CreateFileDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: fileTreeDialogWidth
    });
  }

  showCreateFolder(item: CreateFolderDialogData): void {
    this.dialogService.open(CreateFolderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: fileTreeDialogWidth
    });
  }

  showDeleteFolder(item: DeleteFolderDialogData): void {
    this.dialogService.open(DeleteFolderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showRenameFolder(item: RenameFolderDialogData): void {
    this.dialogService.open(RenameFolderDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: fileTreeDialogWidth
    });
  }

  showRenameFile(item: RenameFileDialogData): void {
    this.dialogService.open(RenameFileDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: fileTreeDialogWidth
    });
  }

  showDeleteFile(item: DeleteFileDialogData): void {
    this.dialogService.open(DeleteFileDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showDiscardChanges(item: DiscardChangesDialogData): void {
    this.dialogService.open(DiscardChangesDialogComponent, {
      enableClose: { escape: true, backdrop: false },
      closeButton: false,
      data: item
    });
  }

  showDeleteSession(item: DeleteSessionDialogData): void {
    this.dialogService.open(DeleteSessionDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item
    });
  }

  showEditChartValue(item: {
    field: EditChartValue;
  }): Observable<EditChartValue> {
    let { field } = item;

    let dialog: DialogRef<EditChartValue, EditChartValue> =
      this.dialogService.open(EditChartValueDialogComponent, {
        enableClose: { escape: true, backdrop: false },
        closeButton: false,
        width: 'min(100%, 480px)',
        data: field
      });

    return dialog.afterClosed$;
  }

  showEditSessionTitle(item: EditSessionTitleDialogData): void {
    this.dialogService.open(EditSessionTitleDialogComponent, {
      enableClose: false,
      closeButton: false,
      data: item,
      width: 'min(100%, 440px)'
    });
  }

  showToolOutput(item: ToolOutputDialogData): void {
    this.dialogService.open(ToolOutputDialogComponent, {
      enableClose: false,
      data: item,
      width: '50vw'
    });
  }

  showFileDiffs(item: FileDiffsDialogData): void {
    this.dialogService.open(FileDiffsDialogComponent, {
      enableClose: false,
      data: item,
      width: '80vw'
    });
  }

  showSchemaGraphDialog(item: SchemaGraphDialogData): void {
    this.dialogService.open(SchemaGraphDialogComponent, {
      enableClose: false,
      data: item,
      width: '90vw',
      height: '85vh'
    });
  }

  showSample(item: SampleDialogData): Observable<unknown> {
    let columnsCount = item.columnNames.length;

    let minWidth = 500;

    let calculatedWidth = Math.max(columnsCount * 300 + 64, minWidth);

    let maxWidth = window.innerWidth * 0.9;

    let dialog: DialogRef<SampleDialogData, unknown> = this.dialogService.open(
      SampleDialogComponent,
      {
        enableClose: false,
        data: item,
        width: Math.min(calculatedWidth, maxWidth)
      }
    );

    let afterClosed$: Observable<unknown> = dialog?.afterClosed$;

    return afterClosed$;
  }
}
