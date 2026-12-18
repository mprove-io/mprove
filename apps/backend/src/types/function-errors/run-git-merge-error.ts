import type { WithLockedMergeDraftError } from '#backend/types/function-errors/with-locked-merge-draft-error';
import type { SendToDiskError } from '#common/types/backend/function-errors/send-to-disk-error';

export type RunGitMergeError = WithLockedMergeDraftError | SendToDiskError;
