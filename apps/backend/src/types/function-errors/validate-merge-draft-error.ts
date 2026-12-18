import type { CompileMergeDraftError } from '#backend/types/function-errors/compile-merge-draft-error';
import type { WithLockedMergeDraftError } from '#backend/types/function-errors/with-locked-merge-draft-error';
import type { BackendMergeDraftSupersededError } from '#common/types/backend/errors/backend-merge-draft-superseded-error';

export type ValidateMergeDraftError =
  | WithLockedMergeDraftError
  | CompileMergeDraftError
  | BackendMergeDraftSupersededError;
