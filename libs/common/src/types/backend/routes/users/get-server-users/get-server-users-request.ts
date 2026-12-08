import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';
import {
  type ServerUsersSort,
  zServerUsersSort
} from '#common/types/backend/parts/users/server-users-sort';

export type ToBackendGetServerUsersRequest = {
  operation: 'getServerUsers';
  traceId: string;
  idempotencyKey: string;
  input: {
    pageNum: number;
    perPage: number;
    sort?: ServerUsersSort;
  };
};

export let zToBackendGetServerUsersRequest = z
  .strictObject({
    operation: z.literal('getServerUsers'),
    traceId: z.string(),
    idempotencyKey: z.string(),
    input: z
      .object({
        pageNum: z.number(),
        perPage: z.number(),
        sort: zServerUsersSort.nullish()
      })
      .meta({ id: 'ToBackendGetServerUsersInput' })
  })
  .meta({ id: 'ToBackendGetServerUsersRequest' });

assertTypesEqual<
  ToBackendGetServerUsersRequest,
  z.infer<typeof zToBackendGetServerUsersRequest>
>({ value: true });
