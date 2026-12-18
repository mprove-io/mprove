import type { WithLockedMergeDraftError } from '#backend/types/function-errors/with-locked-merge-draft-error';
import type { BackendInvalidRequestError } from '#common/types/backend/errors/backend-invalid-request-error';

export type SaveMergeDraftError =
  | WithLockedMergeDraftError
  | BackendInvalidRequestError;
