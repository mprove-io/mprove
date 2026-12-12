import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type DiskFileLine,
  zDiskFileLine
} from '#common/types/disk/parts/file/disk-file-line';
import type { Extend } from '#common/types/extend';

export type BmlErrorLine = Extend<DiskFileLine, { message?: string }>;

export const zBmlErrorLine = zDiskFileLine.extend({
  message: z.string().nullish()
});

assertTypesEqual<BmlErrorLine, z.infer<typeof zBmlErrorLine>>({ value: true });
