import type { BackendMergeDraftDoesNotExistError } from '#common/types/backend/errors/backend-merge-draft-does-not-exist-error';
import type { BackendMergeDraftSupersededError } from '#common/types/backend/errors/backend-merge-draft-superseded-error';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';

export type HandleMergeDraftFailureError =
  | SendToDiskError
  | BackendMergeDraftDoesNotExistError
  | BackendMergeDraftSupersededError;
