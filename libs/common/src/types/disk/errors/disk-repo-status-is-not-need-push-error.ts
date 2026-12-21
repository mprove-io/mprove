import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskItemStatus,
  zDiskItemStatus
} from '#common/types/disk/parts/repo/disk-item-status';

export type DiskRepoStatusIsNotNeedPushError = {
  code: 'DISK_REPO_STATUS_IS_NOT_NEED_PUSH';
  displayData: DiskItemStatus;
};

export let zDiskRepoStatusIsNotNeedPushError = z.object({
  code: z.literal('DISK_REPO_STATUS_IS_NOT_NEED_PUSH'),
  displayData: zDiskItemStatus
});

assertTypesEqual<
  DiskRepoStatusIsNotNeedPushError,
  z.infer<typeof zDiskRepoStatusIsNotNeedPushError>
>({ value: true });
