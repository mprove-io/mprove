import type { CompileMergeDraftError } from '#backend/types/function-errors/compile-merge-draft-error';
import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { BackendMergeDraftSupersededError } from '#common/types/backend/errors/backend-merge-draft-superseded-error';

export type ValidateMergeDraftError =
  | GetMergeDraftCheckExistsError
  | CompileMergeDraftError
  | BackendMergeDraftSupersededError;
