import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export const branchValidationStatusValues = [
  'empty',
  'stale',
  'invalid',
  'valid'
] as const;

export type BranchValidationStatus =
  (typeof branchValidationStatusValues)[number];

export const zBranchValidationStatus = z.enum(branchValidationStatusValues);

assertTypesEqual<
  BranchValidationStatus,
  z.infer<typeof zBranchValidationStatus>
>({
  value: true
});
