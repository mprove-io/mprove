import type { GetMergeDraftCheckExistsError } from '#backend/types/function-errors/get-merge-draft-check-exists-error';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';

export type RunGitMergeError = GetMergeDraftCheckExistsError | SendToDiskError;
