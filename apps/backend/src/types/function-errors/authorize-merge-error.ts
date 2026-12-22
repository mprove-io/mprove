import type { BackendBranchDoesNotExistError } from '#common/types/backend/errors/backend-branch-does-not-exist-error';
import type { BackendInvalidRequestError } from '#common/types/backend/errors/backend-invalid-request-error';
import type { BackendMergeDraftDoesNotExistError } from '#common/types/backend/errors/backend-merge-draft-does-not-exist-error';
import type { BackendSessionBranchCannotBeMergedError } from '#common/types/backend/errors/backend-session-branch-cannot-be-merged-error';
import type { CheckProjectIsNotRestrictedError } from '#common/types/backend/function-errors/check-project-is-not-restricted-error';
import type { CheckRepoIdError } from '#common/types/backend/function-errors/check-repo-id-error';
import type { DbBranchesFindFirstError } from '#common/types/backend/function-errors/db/branches/db-branches-find-first-error';
import type { DbProjectsFindFirstCheckExistsError } from '#common/types/backend/function-errors/db/projects/db-projects-find-first-check-exists-error';
import type { GetEnvCheckExistsAndAccessError } from '#common/types/backend/function-errors/get-env-check-exists-and-access-error';
import type { GetMemberCheckIsEditorError } from '#common/types/backend/function-errors/get-member-check-is-editor-error';

export type AuthorizeMergeError =
  | BackendMergeDraftDoesNotExistError
  | BackendInvalidRequestError
  | BackendSessionBranchCannotBeMergedError
  | CheckRepoIdError
  | DbProjectsFindFirstCheckExistsError
  | GetMemberCheckIsEditorError
  | CheckProjectIsNotRestrictedError
  | DbBranchesFindFirstError
  | BackendBranchDoesNotExistError
  | GetEnvCheckExistsAndAccessError;
