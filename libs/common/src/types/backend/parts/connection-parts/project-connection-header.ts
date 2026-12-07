import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ApiHeader,
  zApiHeader
} from '#common/types/backend/parts/connection-parts/api-header';
import type { Extend } from '#common/types/extend';

export type ProjectConnectionHeader = Extend<ApiHeader, { hasValue?: boolean }>;

export const zProjectConnectionHeader = zApiHeader.extend({
  hasValue: z.boolean().nullish()
});

assertTypesEqual<
  ProjectConnectionHeader,
  z.infer<typeof zProjectConnectionHeader>
>({
  value: true
});
