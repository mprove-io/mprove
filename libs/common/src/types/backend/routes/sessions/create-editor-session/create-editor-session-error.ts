import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type BackendCodexAuthSignInRequiredError,
  zBackendCodexAuthSignInRequiredError
} from '#common/types/backend/errors/backend-codex-auth-sign-in-required-error';
import {
  type BackendCodexAuthTokenExpiresInIsMissingError,
  zBackendCodexAuthTokenExpiresInIsMissingError
} from '#common/types/backend/errors/backend-codex-auth-token-expires-in-is-missing-error';
import {
  type BackendCodexAuthTokenExpiresInIsTooShortError,
  zBackendCodexAuthTokenExpiresInIsTooShortError
} from '#common/types/backend/errors/backend-codex-auth-token-expires-in-is-too-short-error';
import {
  type BackendCreateSessionFailedError,
  zBackendCreateSessionFailedError
} from '#common/types/backend/errors/backend-create-session-failed-error';
import {
  type BackendEnvDoesNotExistError,
  zBackendEnvDoesNotExistError
} from '#common/types/backend/errors/backend-env-does-not-exist-error';
import {
  type BackendErrorResponseFromBlockmlError,
  zBackendErrorResponseFromBlockmlError
} from '#common/types/backend/errors/backend-error-response-from-blockml-error';
import {
  type BackendErrorResponseFromDiskError,
  zBackendErrorResponseFromDiskError
} from '#common/types/backend/errors/backend-error-response-from-disk-error';
import {
  type BackendFailedToGetInitialCommitError,
  zBackendFailedToGetInitialCommitError
} from '#common/types/backend/errors/backend-failed-to-get-initial-commit-error';
import {
  type BackendHashSecretIsNotDefinedError,
  zBackendHashSecretIsNotDefinedError
} from '#common/types/backend/errors/backend-hash-secret-is-not-defined-error';
import {
  type BackendLlmModelDoesNotExistError,
  zBackendLlmModelDoesNotExistError
} from '#common/types/backend/errors/backend-llm-model-does-not-exist-error';
import {
  type BackendLlmModelNotAvailableInBuilderError,
  zBackendLlmModelNotAvailableInBuilderError
} from '#common/types/backend/errors/backend-llm-model-not-available-in-builder-error';
import {
  type BackendLlmModelNotAvailableInExplorerError,
  zBackendLlmModelNotAvailableInExplorerError
} from '#common/types/backend/errors/backend-llm-model-not-available-in-explorer-error';
import {
  type BackendLlmModelVariantNotAvailableError,
  zBackendLlmModelVariantNotAvailableError
} from '#common/types/backend/errors/backend-llm-model-variant-not-available-error';
import {
  type BackendMemberDoesNotExistError,
  zBackendMemberDoesNotExistError
} from '#common/types/backend/errors/backend-member-does-not-exist-error';
import {
  type BackendMemberDoesNotHaveAccessToEnvError,
  zBackendMemberDoesNotHaveAccessToEnvError
} from '#common/types/backend/errors/backend-member-does-not-have-access-to-env-error';
import {
  type BackendMemberIsNotEditorError,
  zBackendMemberIsNotEditorError
} from '#common/types/backend/errors/backend-member-is-not-editor-error';
import {
  type BackendMessageVariantRequiredError,
  zBackendMessageVariantRequiredError
} from '#common/types/backend/errors/backend-message-variant-required-error';
import {
  type BackendProjectDoesNotExistError,
  zBackendProjectDoesNotExistError
} from '#common/types/backend/errors/backend-project-does-not-exist-error';
import {
  type BackendPromptFailedError,
  zBackendPromptFailedError
} from '#common/types/backend/errors/backend-prompt-failed-error';
import {
  type BackendProviderApiKeyRequiredError,
  zBackendProviderApiKeyRequiredError
} from '#common/types/backend/errors/backend-provider-api-key-required-error';
import {
  type BackendProviderDoesNotExistError,
  zBackendProviderDoesNotExistError
} from '#common/types/backend/errors/backend-provider-does-not-exist-error';
import {
  type BackendProviderIsDisabledError,
  zBackendProviderIsDisabledError
} from '#common/types/backend/errors/backend-provider-is-disabled-error';
import {
  type BackendRefetchFromOpencodeFailedError,
  zBackendRefetchFromOpencodeFailedError
} from '#common/types/backend/errors/backend-refetch-from-opencode-failed-error';
import {
  type BackendRpcInvalidResponseFormatError,
  zBackendRpcInvalidResponseFormatError
} from '#common/types/backend/errors/backend-rpc-invalid-response-format-error';
import {
  type BackendRpcTimeoutError,
  zBackendRpcTimeoutError
} from '#common/types/backend/errors/backend-rpc-timeout-error';
import {
  type BackendSandboxCreateFailedError,
  zBackendSandboxCreateFailedError
} from '#common/types/backend/errors/backend-sandbox-create-failed-error';
import {
  type BackendSandboxGitCheckoutFailedError,
  zBackendSandboxGitCheckoutFailedError
} from '#common/types/backend/errors/backend-sandbox-git-checkout-failed-error';
import {
  type BackendSandboxGitCloneFailedError,
  zBackendSandboxGitCloneFailedError
} from '#common/types/backend/errors/backend-sandbox-git-clone-failed-error';
import {
  type BackendSandboxHealthCheckFailedError,
  zBackendSandboxHealthCheckFailedError
} from '#common/types/backend/errors/backend-sandbox-health-check-failed-error';
import {
  type BackendSchedulerPublishReloadSessionFailedError,
  zBackendSchedulerPublishReloadSessionFailedError
} from '#common/types/backend/errors/backend-scheduler-publish-reload-session-failed-error';
import {
  type BackendSessionNotFoundError,
  zBackendSessionNotFoundError
} from '#common/types/backend/errors/backend-session-not-found-error';
import {
  type BackendSseStreamFailedError,
  zBackendSseStreamFailedError
} from '#common/types/backend/errors/backend-sse-stream-failed-error';
import {
  type BackendTooManyActiveEditorSessionsError,
  zBackendTooManyActiveEditorSessionsError
} from '#common/types/backend/errors/backend-too-many-active-editor-sessions-error';
import {
  type BackendTransactionRetryError,
  zBackendTransactionRetryError
} from '#common/types/backend/errors/backend-transaction-retry-error';
import {
  type BackendUnknownSandboxTypeError,
  zBackendUnknownSandboxTypeError
} from '#common/types/backend/errors/backend-unknown-sandbox-type-error';
import {
  type BackendUserProfileCodexAuthNotSetError,
  zBackendUserProfileCodexAuthNotSetError
} from '#common/types/backend/errors/backend-user-profile-codex-auth-not-set-error';
import {
  type BackendWrongTotalDiskShardsError,
  zBackendWrongTotalDiskShardsError
} from '#common/types/backend/errors/backend-wrong-total-disk-shards-error';

export type ToBackendCreateEditorSessionError =
  | BackendCodexAuthSignInRequiredError
  | BackendCodexAuthTokenExpiresInIsMissingError
  | BackendCodexAuthTokenExpiresInIsTooShortError
  | BackendCreateSessionFailedError
  | BackendEnvDoesNotExistError
  | BackendErrorResponseFromBlockmlError
  | BackendErrorResponseFromDiskError
  | BackendFailedToGetInitialCommitError
  | BackendHashSecretIsNotDefinedError
  | BackendMemberDoesNotExistError
  | BackendMemberDoesNotHaveAccessToEnvError
  | BackendMemberIsNotEditorError
  | BackendMessageVariantRequiredError
  | BackendProjectDoesNotExistError
  | BackendPromptFailedError
  | BackendProviderApiKeyRequiredError
  | BackendProviderDoesNotExistError
  | BackendProviderIsDisabledError
  | BackendLlmModelDoesNotExistError
  | BackendLlmModelNotAvailableInBuilderError
  | BackendLlmModelNotAvailableInExplorerError
  | BackendLlmModelVariantNotAvailableError
  | BackendRefetchFromOpencodeFailedError
  | BackendRpcInvalidResponseFormatError
  | BackendRpcTimeoutError
  | BackendSandboxCreateFailedError
  | BackendSandboxGitCheckoutFailedError
  | BackendSandboxGitCloneFailedError
  | BackendSandboxHealthCheckFailedError
  | BackendSchedulerPublishReloadSessionFailedError
  | BackendSessionNotFoundError
  | BackendSseStreamFailedError
  | BackendTooManyActiveEditorSessionsError
  | BackendTransactionRetryError
  | BackendUnknownSandboxTypeError
  | BackendUserProfileCodexAuthNotSetError
  | BackendWrongTotalDiskShardsError;

export let zToBackendCreateEditorSessionError = z.discriminatedUnion('code', [
  zBackendCodexAuthSignInRequiredError,
  zBackendCodexAuthTokenExpiresInIsMissingError,
  zBackendCodexAuthTokenExpiresInIsTooShortError,
  zBackendCreateSessionFailedError,
  zBackendEnvDoesNotExistError,
  zBackendErrorResponseFromBlockmlError,
  zBackendErrorResponseFromDiskError,
  zBackendFailedToGetInitialCommitError,
  zBackendHashSecretIsNotDefinedError,
  zBackendMemberDoesNotExistError,
  zBackendMemberDoesNotHaveAccessToEnvError,
  zBackendMemberIsNotEditorError,
  zBackendMessageVariantRequiredError,
  zBackendProjectDoesNotExistError,
  zBackendPromptFailedError,
  zBackendProviderApiKeyRequiredError,
  zBackendProviderDoesNotExistError,
  zBackendProviderIsDisabledError,
  zBackendLlmModelDoesNotExistError,
  zBackendLlmModelNotAvailableInBuilderError,
  zBackendLlmModelNotAvailableInExplorerError,
  zBackendLlmModelVariantNotAvailableError,
  zBackendRefetchFromOpencodeFailedError,
  zBackendRpcInvalidResponseFormatError,
  zBackendRpcTimeoutError,
  zBackendSandboxCreateFailedError,
  zBackendSandboxGitCheckoutFailedError,
  zBackendSandboxGitCloneFailedError,
  zBackendSandboxHealthCheckFailedError,
  zBackendSchedulerPublishReloadSessionFailedError,
  zBackendSessionNotFoundError,
  zBackendSseStreamFailedError,
  zBackendTooManyActiveEditorSessionsError,
  zBackendTransactionRetryError,
  zBackendUnknownSandboxTypeError,
  zBackendUserProfileCodexAuthNotSetError,
  zBackendWrongTotalDiskShardsError
]);

assertTypesEqual<
  ToBackendCreateEditorSessionError,
  z.infer<typeof zToBackendCreateEditorSessionError>
>({ value: true });
