import type { ConfigService } from '@nestjs/config';
import type { BackendConfig } from '#backend/config/backend-config';
import type { StructTab } from '#backend/drizzle/postgres/tables/structs';
import {
  PROJECT_CONFIG_CURRENCY_PREFIX,
  PROJECT_CONFIG_CURRENCY_SUFFIX,
  PROJECT_CONFIG_DEFAULT_TIMEZONE,
  PROJECT_CONFIG_FORMAT_NUMBER,
  PROJECT_CONFIG_THOUSANDS_SEPARATOR
} from '#common/constants/top';

export function getEmptyStruct(item: {
  structId: string;
  projectId: string;
  cs: ConfigService<BackendConfig>;
}): StructTab {
  let { structId, projectId, cs } = item;

  let emptyStruct: StructTab = {
    structId: structId,
    projectId: projectId,
    errors: [],
    modelFilePaths: [],
    metrics: [],
    presets: [],
    spaces: [],
    extraSchemas: [],
    mproveConfig: {
      mproveDirValue: './data',
      weekStart: 'Sunday',
      allowTimezones: true,
      caseSensitiveStringFilters: false,
      defaultTimezone: PROJECT_CONFIG_DEFAULT_TIMEZONE,
      formatNumber: PROJECT_CONFIG_FORMAT_NUMBER,
      currencyPrefix: PROJECT_CONFIG_CURRENCY_PREFIX,
      currencySuffix: PROJECT_CONFIG_CURRENCY_SUFFIX,
      thousandsSeparator: PROJECT_CONFIG_THOUSANDS_SEPARATOR
    },
    mproveExplorer: undefined,
    mproveVersion:
      cs.get<BackendConfig['mproveReleaseTag']>('mproveReleaseTag'),
    keyTag: undefined,
    serverTs: undefined
  };

  return emptyStruct;
}
