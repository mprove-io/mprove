import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type GetChangesToCommitError,
  zGetChangesToCommitError
} from '#common/types/node-common/function-errors/get-changes-to-commit-error';

export type DiskGetRepoStatusError = GetChangesToCommitError;

export let zDiskGetRepoStatusError = zGetChangesToCommitError;

assertTypesEqual<
  DiskGetRepoStatusError,
  z.infer<typeof zDiskGetRepoStatusError>
>({
  value: true
});
