import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type OptionsPrestoTrinoCommon,
  zOptionsPrestoTrinoCommon
} from '#common/types/backend/parts/connection-parts/options-presto-trino-common';
import type { Extend } from '#common/types/extend';

export type OptionsPresto = Extend<
  OptionsPrestoTrinoCommon,
  { port?: number; extraPort?: number }
>;

export let zOptionsPresto = zOptionsPrestoTrinoCommon
  .extend({
    port: z.number().int().nullish(),
    extraPort: z.number().int().min(1).max(65535).nullish()
  })
  .meta({ id: 'OptionsPresto' });

assertTypesEqual<OptionsPresto, z.infer<typeof zOptionsPresto>>({
  value: true
});
