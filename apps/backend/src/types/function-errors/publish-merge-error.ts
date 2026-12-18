import type { CompleteMergeError } from '#backend/types/function-errors/complete-merge-error';
import type { RunGitMergeError } from '#backend/types/function-errors/run-git-merge-error';

export type PublishMergeError = RunGitMergeError | CompleteMergeError;
