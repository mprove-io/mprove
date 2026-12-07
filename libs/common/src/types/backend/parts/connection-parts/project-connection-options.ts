import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ConnectionOptions,
  zConnectionOptions
} from '#common/types/backend/parts/connection-parts/connection-options';
import {
  type OptionsStoreApi,
  zOptionsStoreApi
} from '#common/types/backend/parts/connection-parts/options-store-api';
import {
  type OptionsStoreGoogleApi,
  zOptionsStoreGoogleApi
} from '#common/types/backend/parts/connection-parts/options-store-google-api';
import {
  type ProjectConnectionHeader,
  zProjectConnectionHeader
} from '#common/types/backend/parts/connection-parts/project-connection-header';
import type { Extend } from '#common/types/extend';

export type ProjectConnectionOptions = Extend<
  ConnectionOptions,
  {
    storeApi?: Extend<OptionsStoreApi, { headers?: ProjectConnectionHeader[] }>;
    storeGoogleApi?: Extend<
      OptionsStoreGoogleApi,
      { headers?: ProjectConnectionHeader[] }
    >;
  }
>;

export const zProjectConnectionOptions = zConnectionOptions.extend({
  storeApi: zOptionsStoreApi
    .extend({ headers: z.array(zProjectConnectionHeader).nullish() })
    .nullish(),
  storeGoogleApi: zOptionsStoreGoogleApi
    .extend({ headers: z.array(zProjectConnectionHeader).nullish() })
    .nullish()
});

assertTypesEqual<
  ProjectConnectionOptions,
  z.infer<typeof zProjectConnectionOptions>
>({
  value: true
});
