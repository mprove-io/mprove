import { GetAvatarBigController } from './controllers/avatars/get-avatar-big/get-avatar-big.controller';
import { SetAvatarController } from './controllers/avatars/set-avatar/set-avatar.controller';
import { CreateBranchController } from './controllers/branches/create-branch/create-branch.controller';
import { DeleteBranchController } from './controllers/branches/delete-branch/delete-branch.controller';
import { GetBranchesListController } from './controllers/branches/get-branches-list/get-branches-list.controller';
import { IsBranchExistController } from './controllers/branches/is-branch-exist/is-branch-exist.controller';
import { ClearCachedColumnController } from './controllers/cached-columns/clear-cached-column/clear-cached-column.controller';
import { GetCachedColumnsController } from './controllers/cached-columns/get-cached-columns/get-cached-columns.controller';
import { RefreshCachedColumnController } from './controllers/cached-columns/refresh-cached-column/refresh-cached-column.controller';
import { ViewCachedColumnController } from './controllers/cached-columns/view-cached-column/view-cached-column.controller';
import { MoveCatalogNodeController } from './controllers/catalogs/move-catalog-node/move-catalog-node.controller';
import { RenameCatalogNodeController } from './controllers/catalogs/rename-catalog-node/rename-catalog-node.controller';
import { CreateDraftChartController } from './controllers/charts/create-draft-chart/create-draft-chart.controller';
import { DeleteChartController } from './controllers/charts/delete-chart/delete-chart.controller';
import { DeleteDraftChartsController } from './controllers/charts/delete-draft-charts/delete-draft-charts.controller';
import { EditDraftChartController } from './controllers/charts/edit-draft-chart/edit-draft-chart.controller';
import { GetChartController } from './controllers/charts/get-chart/get-chart.controller';
import { GetChartsController } from './controllers/charts/get-charts/get-charts.controller';
import { GetExplorerChartTabController } from './controllers/charts/get-explorer-chart-tab/get-explorer-chart-tab.controller';
import { SaveCreateChartController } from './controllers/charts/save-create-chart/save-create-chart.controller';
import { SaveModifyChartController } from './controllers/charts/save-modify-chart/save-modify-chart.controller';
import { CheckController } from './controllers/check/check/check.controller';
import { CheckSignUpController } from './controllers/check/check-sign-up/check-sign-up.controller';
import { CreateConnectionController } from './controllers/connections/create-connection/create-connection.controller';
import { DeleteConnectionController } from './controllers/connections/delete-connection/delete-connection.controller';
import { EditConnectionController } from './controllers/connections/edit-connection/edit-connection.controller';
import { GetConnectionSampleController } from './controllers/connections/get-connection-sample/get-connection-sample.controller';
import { GetConnectionSchemasController } from './controllers/connections/get-connection-schemas/get-connection-schemas.controller';
import { GetConnectionsController } from './controllers/connections/get-connections/get-connections.controller';
import { GetConnectionsListController } from './controllers/connections/get-connections-list/get-connections-list.controller';
import { TestConnectionController } from './controllers/connections/test-connection/test-connection.controller';
import { CreateDraftDashboardController } from './controllers/dashboards/create-draft-dashboard/create-draft-dashboard.controller';
import { DeleteDashboardController } from './controllers/dashboards/delete-dashboard/delete-dashboard.controller';
import { DeleteDraftDashboardsController } from './controllers/dashboards/delete-draft-dashboards/delete-draft-dashboards.controller';
import { EditDraftDashboardController } from './controllers/dashboards/edit-draft-dashboard/edit-draft-dashboard.controller';
import { GetDashboardController } from './controllers/dashboards/get-dashboard/get-dashboard.controller';
import { GetDashboardsController } from './controllers/dashboards/get-dashboards/get-dashboards.controller';
import { SaveCreateDashboardController } from './controllers/dashboards/save-create-dashboard/save-create-dashboard.controller';
import { SaveModifyDashboardController } from './controllers/dashboards/save-modify-dashboard/save-modify-dashboard.controller';
import { CreateEnvController } from './controllers/envs/create-env/create-env.controller';
import { CreateEnvUserController } from './controllers/envs/create-env-user/create-env-user.controller';
import { CreateEnvVarController } from './controllers/envs/create-env-var/create-env-var.controller';
import { DeleteEnvController } from './controllers/envs/delete-env/delete-env.controller';
import { DeleteEnvUserController } from './controllers/envs/delete-env-user/delete-env-user.controller';
import { DeleteEnvVarController } from './controllers/envs/delete-env-var/delete-env-var.controller';
import { EditEnvFallbacksController } from './controllers/envs/edit-env-fallbacks/edit-env-fallbacks.controller';
import { EditEnvVarController } from './controllers/envs/edit-env-var/edit-env-var.controller';
import { GetEnvsController } from './controllers/envs/get-envs/get-envs.controller';
import { GetEnvsListController } from './controllers/envs/get-envs-list/get-envs-list.controller';
import { SetFavoriteController } from './controllers/favorites/set-favorite/set-favorite.controller';
import { CreateFileController } from './controllers/files/create-file/create-file.controller';
import { DeleteFileController } from './controllers/files/delete-file/delete-file.controller';
import { GetFileController } from './controllers/files/get-file/get-file.controller';
import { SaveFileController } from './controllers/files/save-file/save-file.controller';
import { ValidateFilesController } from './controllers/files/validate-files/validate-files.controller';
import { CreateFolderController } from './controllers/folders/create-folder/create-folder.controller';
import { DeleteFolderController } from './controllers/folders/delete-folder/delete-folder.controller';
import { CreateGivenController } from './controllers/givens/create-given/create-given.controller';
import { DeleteGivenController } from './controllers/givens/delete-given/delete-given.controller';
import { EditGivenController } from './controllers/givens/edit-given/edit-given.controller';
import { GetGivensController } from './controllers/givens/get-givens/get-givens.controller';
import { CreateLlmModelController } from './controllers/llm-models/create-llm-model/create-llm-model.controller';
import { DeleteLlmModelController } from './controllers/llm-models/delete-llm-model/delete-llm-model.controller';
import { EditLlmModelController } from './controllers/llm-models/edit-llm-model/edit-llm-model.controller';
import { GetLlmModelPartsController } from './controllers/llm-models/get-llm-model-parts/get-llm-model-parts.controller';
import { GetLlmModelsWithProviderController } from './controllers/llm-models/get-llm-models-with-provider/get-llm-models-with-provider.controller';
import { DuplicateMconfigAndQueryController } from './controllers/mconfigs/duplicate-mconfig-and-query/duplicate-mconfig-and-query.controller';
import { GroupMetricByDimensionController } from './controllers/mconfigs/group-metric-by-dimension/group-metric-by-dimension.controller';
import { SuggestDimensionValuesController } from './controllers/mconfigs/suggest-dimension-values/suggest-dimension-values.controller';
import { GetConnectionSampleTool } from './controllers/mcp-tools/get-connection-sample/get-connection-sample.tool';
import { GetConnectionSchemasTool } from './controllers/mcp-tools/get-connection-schemas/get-connection-schemas.tool';
import { GetConnectionsListTool } from './controllers/mcp-tools/get-connections-list/get-connections-list.tool';
import { GetModelTool } from './controllers/mcp-tools/get-model/get-model.tool';
import { GetQueryInfoTool } from './controllers/mcp-tools/get-query-info/get-query-info.tool';
import { GetSkillsTool } from './controllers/mcp-tools/get-skills/get-skills.tool';
import { GetStateTool } from './controllers/mcp-tools/get-state/get-state.tool';
import { ListDocsTool } from './controllers/mcp-tools/list-docs/list-docs.tool';
import { McpHttpController } from './controllers/mcp-tools/mcp-http.controller';
import { ReadDocsTool } from './controllers/mcp-tools/read-docs/read-docs.tool';
import { RunTool } from './controllers/mcp-tools/run/run.tool';
import { SearchDocsTool } from './controllers/mcp-tools/search-docs/search-docs.tool';
import { ValidateFilesTool } from './controllers/mcp-tools/validate-files/validate-files.tool';
import { FullMcpJsonController } from './controllers/mcp-tools-full-json/full-mcp-json.controller';
import { CreateMemberController } from './controllers/members/create-member/create-member.controller';
import { DeleteMemberController } from './controllers/members/delete-member/delete-member.controller';
import { EditMemberController } from './controllers/members/edit-member/edit-member.controller';
import { GetMemberGivensController } from './controllers/members/get-member-givens/get-member-givens.controller';
import { GetMembersController } from './controllers/members/get-members/get-members.controller';
import { GetMembersListController } from './controllers/members/get-members-list/get-members-list.controller';
import { CommitMergeDraftController } from './controllers/merge-drafts/commit-merge-draft/commit-merge-draft.controller';
import { DiscardMergeDraftController } from './controllers/merge-drafts/discard-merge-draft/discard-merge-draft.controller';
import { GetMergeDraftController } from './controllers/merge-drafts/get-merge-draft/get-merge-draft.controller';
import { GetMergeDraftFileController } from './controllers/merge-drafts/get-merge-draft-file/get-merge-draft-file.controller';
import { RefreshMergeDraftController } from './controllers/merge-drafts/refresh-merge-draft/refresh-merge-draft.controller';
import { SaveMergeDraftController } from './controllers/merge-drafts/save-merge-draft/save-merge-draft.controller';
import { ValidateMergeDraftController } from './controllers/merge-drafts/validate-merge-draft/validate-merge-draft.controller';
import { GetModelController } from './controllers/models/get-model/get-model.controller';
import { GetModelsController } from './controllers/models/get-models/get-models.controller';
import { CheckLastNavController } from './controllers/nav/check-last-nav/check-last-nav.controller';
import { GetNavController } from './controllers/nav/get-nav/get-nav.controller';
import { CreateOrgController } from './controllers/orgs/create-org/create-org.controller';
import { DeleteOrgController } from './controllers/orgs/delete-org/delete-org.controller';
import { GetOrgController } from './controllers/orgs/get-org/get-org.controller';
import { GetOrgsListController } from './controllers/orgs/get-orgs-list/get-orgs-list.controller';
import { IsOrgExistController } from './controllers/orgs/is-org-exist/is-org-exist.controller';
import { SetOrgInfoController } from './controllers/orgs/set-org-info/set-org-info.controller';
import { SetOrgOwnerController } from './controllers/orgs/set-org-owner/set-org-owner.controller';
import { CreateProjectController } from './controllers/projects/create-project/create-project.controller';
import { DeleteProjectController } from './controllers/projects/delete-project/delete-project.controller';
import { GenerateProjectRemoteKeyController } from './controllers/projects/generate-project-remote-key/generate-project-remote-key.controller';
import { GetProjectController } from './controllers/projects/get-project/get-project.controller';
import { GetProjectsListController } from './controllers/projects/get-projects-list/get-projects-list.controller';
import { IsProjectExistController } from './controllers/projects/is-project-exist/is-project-exist.controller';
import { SetProjectInfoController } from './controllers/projects/set-project-info/set-project-info.controller';
import { SetProjectSandboxProviderController } from './controllers/projects/set-project-sandbox-provider/set-project-sandbox-provider.controller';
import { CreateProviderController } from './controllers/providers/create-provider/create-provider.controller';
import { DeleteProviderController } from './controllers/providers/delete-provider/delete-provider.controller';
import { EditProviderController } from './controllers/providers/edit-provider/edit-provider.controller';
import { GetProvidersController } from './controllers/providers/get-providers/get-providers.controller';
import { ToggleProviderController } from './controllers/providers/toggle-provider/toggle-provider.controller';
import { CancelQueriesController } from './controllers/queries/cancel-queries/cancel-queries.controller';
import { GetQueriesController } from './controllers/queries/get-queries/get-queries.controller';
import { GetQueryController } from './controllers/queries/get-query/get-query.controller';
import { GetQueryInfoController } from './controllers/queries/get-query-info/get-query-info.controller';
import { RunQueriesController } from './controllers/queries/run-queries/run-queries.controller';
import { RunQueriesDryController } from './controllers/queries/run-queries-dry/run-queries-dry.controller';
import { CreateDraftReportController } from './controllers/reports/create-draft-report/create-draft-report.controller';
import { DeleteDraftReportsController } from './controllers/reports/delete-draft-reports/delete-draft-reports.controller';
import { DeleteReportController } from './controllers/reports/delete-report/delete-report.controller';
import { EditDraftReportController } from './controllers/reports/edit-draft-report/edit-draft-report.controller';
import { GetReportController } from './controllers/reports/get-report/get-report.controller';
import { GetReportsController } from './controllers/reports/get-reports/get-reports.controller';
import { SaveCreateReportController } from './controllers/reports/save-create-report/save-create-report.controller';
import { SaveModifyReportController } from './controllers/reports/save-modify-report/save-modify-report.controller';
import { CommitRepoController } from './controllers/repos/commit-repo/commit-repo.controller';
import { GetDevRepoStatusController } from './controllers/repos/get-dev-repo-status/get-dev-repo-status.controller';
import { GetRepoController } from './controllers/repos/get-repo/get-repo.controller';
import { MergeRepoController } from './controllers/repos/merge-repo/merge-repo.controller';
import { PullRepoController } from './controllers/repos/pull-repo/pull-repo.controller';
import { PushRepoController } from './controllers/repos/push-repo/push-repo.controller';
import { RevertRepoToLastCommitController } from './controllers/repos/revert-repo-to-last-commit/revert-repo-to-last-commit.controller';
import { RevertRepoToRemoteController } from './controllers/repos/revert-repo-to-remote/revert-repo-to-remote.controller';
import { SyncRepoController } from './controllers/repos/sync-repo/sync-repo.controller';
import { CreateRoleController } from './controllers/roles/create-role/create-role.controller';
import { CreateRoleGivenController } from './controllers/roles/create-role-given/create-role-given.controller';
import { DeleteRoleController } from './controllers/roles/delete-role/delete-role.controller';
import { DeleteRoleGivenController } from './controllers/roles/delete-role-given/delete-role-given.controller';
import { EditRoleGivenController } from './controllers/roles/edit-role-given/edit-role-given.controller';
import { GetRolesController } from './controllers/roles/get-roles/get-roles.controller';
import { RunController } from './controllers/run/run/run.controller';
import { ArchiveSessionController } from './controllers/sessions/archive-session/archive-session.controller';
import { CloseExplorerSessionTabController } from './controllers/sessions/close-explorer-session-tab/close-explorer-session-tab.controller';
import { CreateEditorSessionController } from './controllers/sessions/create-editor-session/create-editor-session.controller';
import { CreateExplorerSessionController } from './controllers/sessions/create-explorer-session/create-explorer-session.controller';
import { CreateSessionSseTicketController } from './controllers/sessions/create-session-sse-ticket/create-session-sse-ticket.controller';
import { DeleteSessionController } from './controllers/sessions/delete-session/delete-session.controller';
import { GetSessionController } from './controllers/sessions/get-session/get-session.controller';
import { GetSessionEventsSseController } from './controllers/sessions/get-session-events-sse/get-session-events-sse.controller';
import { GetSessionsListController } from './controllers/sessions/get-sessions-list/get-sessions-list.controller';
import { PauseEditorSessionController } from './controllers/sessions/pause-editor-session/pause-editor-session.controller';
import { SendMessageToEditorSessionController } from './controllers/sessions/send-message-to-editor-session/send-message-to-editor-session.controller';
import { SendMessageToExplorerSessionController } from './controllers/sessions/send-message-to-explorer-session/send-message-to-explorer-session.controller';
import { SetSessionTitleController } from './controllers/sessions/set-session-title/set-session-title.controller';
import { GetSkillsController } from './controllers/skills/get-skills/get-skills.controller';
import { SpecialRebuildStructsController } from './controllers/special/special-rebuild-structs/special-rebuild-structs.controller';
import { GetStateController } from './controllers/state/get-state/get-state.controller';
import { GetStructController } from './controllers/structs/get-struct/get-struct.controller';
import { GetSuggestFieldsController } from './controllers/suggest-fields/get-suggest-fields/get-suggest-fields.controller';
import { TelemetryLogsController } from './controllers/telemetry/telemetry-logs/telemetry-logs.controller';
import { TelemetryMetricsController } from './controllers/telemetry/telemetry-metrics/telemetry-metrics.controller';
import { TelemetryTracesController } from './controllers/telemetry/telemetry-traces/telemetry-traces.controller';
import { CloneTestRepoController } from './controllers/test-routes/clone-test-repo/clone-test-repo.controller';
import { DeleteRecordsController } from './controllers/test-routes/delete-records/delete-records.controller';
import { GetRebuildStructController } from './controllers/test-routes/get-rebuild-struct/get-rebuild-struct.controller';
import { SeedRecordsController } from './controllers/test-routes/seed-records/seed-records.controller';
import { CompleteUserRegistrationController } from './controllers/users/complete-user-registration/complete-user-registration.controller';
import { ConfirmUserEmailController } from './controllers/users/confirm-user-email/confirm-user-email.controller';
import { DeleteUserController } from './controllers/users/delete-user/delete-user.controller';
import { DeleteUserApiKeyController } from './controllers/users/delete-user-api-key/delete-user-api-key.controller';
import { DeleteUserCodexAuthController } from './controllers/users/delete-user-codex-auth/delete-user-codex-auth.controller';
import { GenerateUserApiKeyController } from './controllers/users/generate-user-api-key/generate-user-api-key.controller';
import { GetOrgUsersController } from './controllers/users/get-org-users/get-org-users.controller';
import { GetServerUsersController } from './controllers/users/get-server-users/get-server-users.controller';
import { GetUserGivensController } from './controllers/users/get-user-givens/get-user-givens.controller';
import { GetUserProfileController } from './controllers/users/get-user-profile/get-user-profile.controller';
import { LoginUserController } from './controllers/users/login-user/login-user.controller';
import { LogoutUserController } from './controllers/users/logout-user/logout-user.controller';
import { PollUserCodexAuthController } from './controllers/users/poll-user-codex-auth/poll-user-codex-auth.controller';
import { RegisterUserController } from './controllers/users/register-user/register-user.controller';
import { ResendUserEmailController } from './controllers/users/resend-user-email/resend-user-email.controller';
import { ResetUserPasswordController } from './controllers/users/reset-user-password/reset-user-password.controller';
import { SetUserNameController } from './controllers/users/set-user-name/set-user-name.controller';
import { SetUserUiController } from './controllers/users/set-user-ui/set-user-ui.controller';
import { StartUserCodexAuthController } from './controllers/users/start-user-codex-auth/start-user-codex-auth.controller';
import { UpdateUserPasswordController } from './controllers/users/update-user-password/update-user-password.controller';

export const appControllers = [
  McpHttpController,
  GetConnectionSampleTool,
  GetConnectionSchemasTool,
  GetConnectionsListTool,
  GetModelTool,
  GetQueryInfoTool,
  GetSkillsTool,
  GetStateTool,
  ListDocsTool,
  ReadDocsTool,
  RunTool,
  SearchDocsTool,
  ValidateFilesTool,
  CreateEditorSessionController,
  CreateExplorerSessionController,
  CreateSessionSseTicketController,
  SendMessageToExplorerSessionController,
  SendMessageToEditorSessionController,
  GetSessionEventsSseController,
  DeleteSessionController,
  ArchiveSessionController,
  PauseEditorSessionController,
  GetSessionsListController,
  GetSessionController,
  CloseExplorerSessionTabController,
  SetSessionTitleController,
  GetLlmModelsWithProviderController,

  GetAvatarBigController,
  SetAvatarController,

  CreateBranchController,
  DeleteBranchController,
  GetBranchesListController,
  IsBranchExistController,

  MoveCatalogNodeController,
  RenameCatalogNodeController,

  TestConnectionController,
  CreateConnectionController,
  EditConnectionController,
  DeleteConnectionController,
  GetConnectionsController,
  GetConnectionSchemasController,
  GetConnectionSampleController,
  GetCachedColumnsController,
  ViewCachedColumnController,
  RefreshCachedColumnController,
  ClearCachedColumnController,
  GetConnectionsListController,

  CreateProviderController,
  GetProvidersController,
  GetLlmModelPartsController,
  EditProviderController,
  DeleteProviderController,
  ToggleProviderController,
  CreateLlmModelController,
  EditLlmModelController,
  DeleteLlmModelController,

  CreateFileController,
  DeleteFileController,
  GetFileController,
  SaveFileController,
  ValidateFilesController,

  CreateFolderController,
  DeleteFolderController,

  DuplicateMconfigAndQueryController,
  GroupMetricByDimensionController,
  SuggestDimensionValuesController,

  CreateMemberController,
  DeleteMemberController,
  EditMemberController,
  GetMembersController,
  GetMemberGivensController,
  GetMembersListController,

  GetSuggestFieldsController,

  SetFavoriteController,

  GetModelController,
  GetModelsController,

  CheckLastNavController,
  GetNavController,

  GetOrgUsersController,

  CreateOrgController,
  DeleteOrgController,
  GetOrgController,
  GetOrgsListController,
  IsOrgExistController,
  SetOrgInfoController,
  SetOrgOwnerController,

  CreateProjectController,
  DeleteProjectController,
  GenerateProjectRemoteKeyController,
  GetProjectController,
  GetProjectsListController,
  IsProjectExistController,
  SetProjectSandboxProviderController,
  SetProjectInfoController,

  CreateEnvController,
  CreateEnvVarController,
  CreateEnvUserController,
  DeleteEnvController,
  DeleteEnvVarController,
  DeleteEnvUserController,
  EditEnvVarController,
  GetEnvsController,
  GetEnvsListController,
  EditEnvFallbacksController,

  CreateGivenController,
  DeleteGivenController,
  EditGivenController,
  GetGivensController,

  CreateRoleController,
  CreateRoleGivenController,
  EditRoleGivenController,
  DeleteRoleGivenController,
  DeleteRoleController,
  GetRolesController,

  CancelQueriesController,
  GetQueriesController,
  GetQueryController,
  GetQueryInfoController,
  RunQueriesController,
  RunQueriesDryController,

  CloneTestRepoController,
  DeleteRecordsController,
  GetRebuildStructController,
  SeedRecordsController,

  CommitMergeDraftController,
  DiscardMergeDraftController,
  GetMergeDraftController,
  GetMergeDraftFileController,
  RefreshMergeDraftController,
  SaveMergeDraftController,
  ValidateMergeDraftController,

  CommitRepoController,
  GetDevRepoStatusController,
  GetRepoController,
  MergeRepoController,
  PullRepoController,
  PushRepoController,
  RevertRepoToLastCommitController,
  RevertRepoToRemoteController,
  SyncRepoController,

  SpecialRebuildStructsController,

  RunController,

  GetServerUsersController,

  GetStateController,

  GetStructController,

  ConfirmUserEmailController,
  CompleteUserRegistrationController,
  DeleteUserController,
  GetUserGivensController,
  GetUserProfileController,
  LoginUserController,
  LogoutUserController,
  RegisterUserController,
  ResendUserEmailController,
  ResetUserPasswordController,
  SetUserNameController,
  SetUserUiController,
  UpdateUserPasswordController,
  GenerateUserApiKeyController,
  DeleteUserApiKeyController,
  StartUserCodexAuthController,
  PollUserCodexAuthController,
  DeleteUserCodexAuthController,

  CreateDraftChartController,
  DeleteChartController,
  DeleteDraftChartsController,
  EditDraftChartController,
  GetExplorerChartTabController,
  GetChartController,
  GetChartsController,
  SaveCreateChartController,
  SaveModifyChartController,

  CreateDraftDashboardController,
  DeleteDashboardController,
  DeleteDraftDashboardsController,
  EditDraftDashboardController,
  GetDashboardController,
  GetDashboardsController,
  SaveCreateDashboardController,
  SaveModifyDashboardController,

  CreateDraftReportController,
  DeleteReportController,
  DeleteDraftReportsController,
  EditDraftReportController,
  GetReportController,
  GetReportsController,
  SaveCreateReportController,
  SaveModifyReportController,

  TelemetryLogsController,
  TelemetryMetricsController,
  TelemetryTracesController,

  GetSkillsController,

  FullMcpJsonController,

  CheckController,
  CheckSignUpController
];
