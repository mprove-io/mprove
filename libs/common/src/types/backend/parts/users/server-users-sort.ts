import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

const serverUsersSortValues = [
  'created-desc',
  'created-asc',
  'email-asc',
  'email-desc',
  'alias-asc',
  'alias-desc'
] as const;

export type ServerUsersSort = (typeof serverUsersSortValues)[number];

export const zServerUsersSort = z.enum(serverUsersSortValues);

assertTypesEqual<ServerUsersSort, z.infer<typeof zServerUsersSort>>({
  value: true
});
