import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { HandleMergeDraftFailureError } from '#backend/types/function-errors/handle-merge-draft-failure-error';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';

export type RunGitMergeError =
  | GetMergeDraftCheckExistsError
  | HandleMergeDraftFailureError
  | SendToDiskError;
