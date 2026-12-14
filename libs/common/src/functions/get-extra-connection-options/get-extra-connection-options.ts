import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ConnectionOptions } from '#common/types/backend/parts/connection-parts/connection-options';

export function getExtraConnectionOptions(item: {
  options: ConnectionOptions;
}): ConnectionOptions {
  let { options } = item;

  let { databricks, trino, postgres, mysql, presto } = options;

  let result: ConnectionOptions = { ...options };

  if (databricks?.extraHost) {
    let { extraHost, ...rest } = databricks;

    result.databricks = { ...rest, host: extraHost };
  }

  if (trino?.extraServer) {
    let { extraServer, ...rest } = trino;

    result.trino = { ...rest, server: extraServer };
  }

  if (postgres?.extraHost && isDefined(postgres.extraPort)) {
    let { extraHost, extraPort, ...rest } = postgres;

    result.postgres = { ...rest, host: extraHost, port: extraPort };
  }

  if (mysql?.extraHost && isDefined(mysql.extraPort)) {
    let { extraHost, extraPort, ...rest } = mysql;

    result.mysql = { ...rest, host: extraHost, port: extraPort };
  }

  if (presto?.extraServer && isDefined(presto.extraPort)) {
    let { extraServer, extraPort, ...rest } = presto;

    result.presto = { ...rest, server: extraServer, port: extraPort };
  }

  return result;
}
