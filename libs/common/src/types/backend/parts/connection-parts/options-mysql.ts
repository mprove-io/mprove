import { z } from 'zod';
import { assertTypesEqual } from '#common/functions/assert-types-equal/assert-types-equal';

export type OptionsMysql = {
  host?: string;
  extraHost?: string;
  port?: number;
  extraPort?: number;
  database?: string;
  user?: string;
  password?: string;
};

export let zOptionsMysql = z
  .object({
    host: z.string().nullish(),
    extraHost: z.string().nullish(),
    port: z.number().int().nullish(),
    extraPort: z.number().int().min(1).max(65535).nullish(),
    database: z.string().nullish(),
    user: z.string().nullish(),
    password: z.string().nullish()
  })
  .meta({ id: 'OptionsMysql' });

assertTypesEqual<OptionsMysql, z.infer<typeof zOptionsMysql>>({ value: true });
