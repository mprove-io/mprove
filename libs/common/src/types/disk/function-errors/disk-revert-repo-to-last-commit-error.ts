import type { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskFileAlreadyExistError,
  zDiskFileAlreadyExistError
} from '#common/types/disk/errors/disk-file-already-exist-error';

export type DiskRevertRepoToLastCommitError = DiskFileAlreadyExistError;

export const zDiskRevertRepoToLastCommitError = zDiskFileAlreadyExistError;

assertTypesEqual<
  DiskRevertRepoToLastCommitError,
  z.infer<typeof zDiskRevertRepoToLastCommitError>
>({ value: true });
