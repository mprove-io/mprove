import { posix } from 'node:path';
import type { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BlockmlConfig } from '#blockml/config/blockml-config';
import type { RebuildStructPrep } from '#blockml/types/rebuild-struct-prep';
import { MPROVE_CONFIG_FILENAME } from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Ev } from '#common/types/backend/parts/ev';
import type { SelectedGiven } from '#common/types/backend/parts/given/selected-given';
import type { MproveConfig } from '#common/types/backend/parts/mprove-config';
import type { ProjectConnection } from '#common/types/backend/parts/project-connection';
import type { RebuildStructStatelessError } from '#common/types/blockml/function-errors/rebuild-struct-stateless-error';
import type { BmlFile } from '#common/types/blockml/parts/file/bml-file';
import type { FileStore } from '#common/types/blockml/parts/internal/file-store';
import type { Model } from '#common/types/blockml/parts/model/model';
import type { ModelMetric } from '#common/types/blockml/parts/model/model-metric';
import type { Preset } from '#common/types/blockml/parts/preset';
import { buildSpace } from './build-space/build-space';
import { buildYaml } from './build-yaml/build-yaml';
import { getProjectConfig } from './get-project-config/get-project-config';
import { makeEmptyRebuildStructPrep } from './make-empty-rebuild-struct-prep/make-empty-rebuild-struct-prep';
import { rebuildConfiguredStruct } from './rebuild-configured-struct/rebuild-configured-struct';

export async function rebuildStructStateless(item: {
  files: BmlFile[];
  structId: string;
  envId: string;
  evs: Ev[];
  projectConnections: ProjectConnection[];
  selectedGivens: SelectedGiven[];
  mproveDir: string;
  overrideTimezone: string;
  projectId: string;
  isUseCache: boolean;
  cachedMproveConfig: MproveConfig;
  cachedModels: Model[];
  cachedMetrics: ModelMetric[];
  isTest: boolean;
  presets: Preset[];
  cs: ConfigService<BlockmlConfig>;
  logger: Logger;
}): Result.ResultAsync<RebuildStructPrep, RebuildStructStatelessError> {
  let { isUseCache, files, projectConnections, mproveDir, structId, cs } = item;

  if (!isUseCache) {
    let configErrors: BmError[] = [];

    let configBuild = Result.unwrap(
      buildYaml({
        files: files.filter(file => file.name === MPROVE_CONFIG_FILENAME),
        connections: projectConnections,
        mproveDir: mproveDir,
        structId: structId,
        errors: configErrors,
        isUseCache: false,
        caller: 'BuildYaml',
        cs: cs
      })
    );

    if (configErrors.length > 0 || isUndefined(configBuild.projectConfig)) {
      return makeEmptyRebuildStructPrep({ errors: configErrors });
    }
  }

  return Result.pipe(
    Result.succeed(item),
    Result.bind('errors', v => Result.succeed<BmError[]>([])),
    Result.bind('yamlBuildItem', v =>
      buildYaml({
        files: v.files,
        connections: v.projectConnections,
        mproveDir: v.mproveDir,
        structId: v.structId,
        errors: v.errors,
        isUseCache: v.isUseCache,
        caller: 'BuildYaml',
        cs: v.cs
      })
    ),
    Result.bind('stores', v => {
      let stores: FileStore[] =
        v.isUseCache === true
          ? v.cachedModels
              .filter(model => model.type === 'Store')
              .map(model => model.storeContent)
          : v.yamlBuildItem.stores;

      return Result.succeed(stores);
    }),
    Result.bind('projectConfig', v =>
      getProjectConfig({
        isUseCache: v.isUseCache,
        cachedMproveConfig: v.cachedMproveConfig,
        yamlProjectConfig: v.yamlBuildItem.projectConfig
      })
    ),
    Result.bind('spaces', v => {
      let spacesDir: string = isDefined(v.projectId)
        ? posix.join(
            v.projectId,
            v.projectConfig?.mprove_dir ?? './',
            'spaces/'
          )
        : 'spaces/';

      return buildSpace({
        spaces: v.yamlBuildItem.spaces,
        spacesDir: spacesDir,
        errors: v.errors,
        structId: v.structId,
        caller: 'BuildSpace',
        cs: v.cs
      });
    }),
    Result.andThen(async v =>
      isUndefined(v.projectConfig)
        ? makeEmptyRebuildStructPrep({ errors: v.errors })
        : rebuildConfiguredStruct({
            files: v.files,
            structId: v.structId,
            envId: v.envId,
            projectConnections: v.projectConnections,
            selectedGivens: v.selectedGivens,
            projectId: v.projectId,
            isUseCache: v.isUseCache,
            cachedModels: v.cachedModels,
            cachedMetrics: v.cachedMetrics,
            isTest: v.isTest,
            cs: v.cs,
            logger: v.logger,
            presets: v.presets,
            errors: v.errors,
            stores: v.stores,
            schemas: v.yamlBuildItem.schemas,
            reports: v.yamlBuildItem.reports,
            dashboards: v.yamlBuildItem.dashboards,
            charts: v.yamlBuildItem.charts,
            spaces: v.spaces,
            projectConfig: v.projectConfig,
            overrideTimezone: v.overrideTimezone
          })
    )
  );
}
