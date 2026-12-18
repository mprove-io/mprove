import type { DbBridgesFindManyError } from '#common/types/backend/function-errors/db/bridges/db-bridges-find-many-error';
import type { GetModelPartXsError } from '#common/types/backend/function-errors/get-model-part-xs-error';
import type { GetStructCheckExistsError } from '#common/types/backend/function-errors/get-struct-check-exists-error';
import type { RebuildBlockmlBranchBridgesError } from '#common/types/backend/function-errors/rebuild-blockml-branch-bridges-error';
import type { WriteError } from '#common/types/backend/function-errors/write-error';

export type CompleteMergeError =
  | DbBridgesFindManyError
  | RebuildBlockmlBranchBridgesError
  | WriteError
  | GetStructCheckExistsError
  | GetModelPartXsError;
