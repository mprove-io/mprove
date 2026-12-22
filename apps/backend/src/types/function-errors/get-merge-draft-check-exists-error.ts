import type { HandleMergeDraftFailureError } from '#backend/types/function-errors/handle-merge-draft-failure-error';
import type { BackendMergeDraftDoesNotExistError } from '#common/types/backend/errors/backend-merge-draft-does-not-exist-error';
import type { BackendMergeDraftSupersededError } from '#common/types/backend/errors/backend-merge-draft-superseded-error';
import type { BackendMergeDraftUnresolvedError } from '#common/types/backend/errors/backend-merge-draft-unresolved-error';

export type GetMergeDraftCheckExistsError =
  | HandleMergeDraftFailureError
  | BackendMergeDraftDoesNotExistError
  | BackendMergeDraftSupersededError
  | BackendMergeDraftUnresolvedError;
