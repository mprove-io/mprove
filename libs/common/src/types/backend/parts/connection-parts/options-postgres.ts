import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type OptionsPostgres = {
  host?: string;
  extraHost?: string;
  port?: number;
  extraPort?: number;
  database?: string;
  username?: string;
  password?: string;
  isSSL?: boolean;
};

export let zOptionsPostgres = z
  .object({
    host: z.string().nullish(),
    extraHost: z.string().nullish(),
    port: z.number().int().nullish(),
    extraPort: z.number().int().min(1).max(65535).nullish(),
    database: z.string().nullish(),
    username: z.string().nullish(),
    password: z.string().nullish(),
    isSSL: z.boolean().nullish()
  })
  .meta({ id: 'OptionsPostgres' });

assertTypesEqual<OptionsPostgres, z.infer<typeof zOptionsPostgres>>({
  value: true
});
