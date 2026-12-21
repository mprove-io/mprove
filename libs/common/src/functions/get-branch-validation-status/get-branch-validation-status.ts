import { EMPTY_STRUCT_ID } from '#common/constants/top';
import type { BranchValidationStatus } from '#common/types/backend/parts/branches/branch-validation-status';

export function getBranchValidationStatus(item: {
  structId: string;
  needValidate: boolean;
  hasErrors: boolean;
}): BranchValidationStatus {
  let { structId, needValidate, hasErrors } = item;

  let status: BranchValidationStatus =
    structId === EMPTY_STRUCT_ID
      ? 'empty'
      : needValidate
        ? 'stale'
        : hasErrors
          ? 'invalid'
          : 'valid';

  return status;
}
