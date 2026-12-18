import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { BackendInvalidRequestError } from '#common/types/backend/errors/backend-invalid-request-error';

export type SaveMergeDraftError =
  | GetMergeDraftCheckExistsError
  | BackendInvalidRequestError;
