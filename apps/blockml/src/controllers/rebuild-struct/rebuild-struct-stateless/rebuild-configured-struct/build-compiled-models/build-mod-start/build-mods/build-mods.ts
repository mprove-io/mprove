import path from 'node:path';
import {
  type MalloyError,
  type Model as MalloyModel,
  type ModelDef as MalloyModelDef,
  Runtime as MalloyRuntime,
  type SourceDef as MalloySourceDef,
  modelDefToModelInfo
} from '@malloydata/malloy';
import {
  type ModelInfo as MalloyModelInfo,
  type ModelEntryValueWithSource
} from '@malloydata/malloy-interfaces';
import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import fse from 'fs-extra';
import pIteration from 'p-iteration';
import type { Caller } from '#common/types/blockml/diagnostics/caller';
import type { Func } from '#common/types/blockml/diagnostics/func';

const { forEachSeries } = pIteration;

import { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BlockmlConfig } from '#blockml/config/blockml-config';
import { log } from '#blockml/functions/log/log';

import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ProjectConnection } from '#common/types/backend/parts/project-connection';
import type { FileMod } from '#common/types/blockml/parts/internal/file-mod';
import type { WrapResult } from '#common/types/blockml/parts/internal/wrap-result';
import { addTraceSpan } from '#node-common/functions/add-trace-span/add-trace-span';
import type { MalloyConnection } from '#node-common/functions/malloy/make-malloy-connections/make-malloy-connections';
import { errorToWrapResult } from './error-to-wrap-result/error-to-wrap-result';
import { getWrapResult } from './get-wrap-result/get-wrap-result';

let func: Func = 'build-mod-start/build-mods';

export async function buildMods(item: {
  mods: FileMod[];
  malloyConnections: MalloyConnection[];
  connections: ProjectConnection[];
  tempDir: string;
  projectId: string;
  errors: BmError[];
  structId: string;
  caller: Caller;
  cs: ConfigService<BlockmlConfig>;
}): Result.ResultAsync<FileMod[], never> {
  let { caller, structId, projectId, cs } = item;

  log(cs, caller, func, structId, 'input.log', item);

  let newMods: FileMod[] = [];

  let runtime = new MalloyRuntime({
    urlReader: {
      readURL: async (url: URL) => {
        if (
          url.protocol.toLowerCase().startsWith('file') === true &&
          url.pathname.endsWith('.malloy') === false
        ) {
          item.errors.push(
            new BmError({
              title: 'IMPORT_FROM_NON_MALLOY_FILE',
              message:
                'One or more of ".malloy" files has an import from non-malloy file (not supported by Mprove)',
              lines: [
                {
                  line: 0,
                  name: '*.malloy',
                  path: ''
                }
              ]
            })
          );

          return null;
        }

        let blockmlDataPath =
          cs.get<BlockmlConfig['blockmlData']>('blockmlData');

        let resolvedPath = path.resolve(url.pathname);
        let resolvedBase = path.resolve(blockmlDataPath);

        if (
          url.protocol.toLowerCase().startsWith('file') === true &&
          (!resolvedPath.startsWith(resolvedBase + path.sep) ||
            (isDefined(projectId) &&
              !resolvedPath.includes('/' + projectId + '/')))
        ) {
          item.errors.push(
            new BmError({
              title: 'WRONG_IMPORT_PATH_FOR_MALLOY_FILE',
              message:
                'One or more of ".malloy" files has an import with too many "../" segments or with an absolute path (not supported by Mprove)',
              lines: [
                {
                  line: 0,
                  name: '*.malloy',
                  path: ''
                }
              ]
            })
          );

          return null;
        }

        return await fse.readFile(url, 'utf8');
      }
    },
    connections: {
      lookupConnection: async function (name: string) {
        return item.malloyConnections.find(mc => mc.name === name);
      }
    }
  });

  let promises: Promise<WrapResult<MalloyModel>>[] = [];

  let modelPaths = item.mods.map(mod => mod.blockmlPath);

  let uniqueModelPaths = [...new Set(modelPaths)];

  await forEachSeries(uniqueModelPaths, async x => {
    let fullModelPath = x;

    let modelUrl = new URL('file://' + fullModelPath);

    promises.push(
      getWrapResult<MalloyModel>({
        promise: addTraceSpan({
          spanName: 'backend.malloy.getModel',
          fn: () => runtime.getModel(modelUrl)
        })
      }).catch(e => errorToWrapResult<MalloyModel>(e))
    );
  });

  let wrapResults: WrapResult<MalloyModel>[] = await Promise.all(promises);

  await forEachSeries(item.mods, async x => {
    let errorsOnStart = item.errors.length;

    let index = uniqueModelPaths.findIndex(p => p === x.blockmlPath);

    let wrapResult = wrapResults[index];

    if (isDefined(wrapResult.error)) {
      let problems: MalloyError['problems'] = wrapResult.error.problems ?? [];

      let locatedProblems: MalloyError['problems'] = problems.filter(
        y => isDefined(y.at?.url) && isDefined(y.at?.range?.start?.line)
      );

      item.errors.push(
        new BmError({
          title: 'FAILED_TO_COMPILE_MALLOY',
          message: wrapResult.errorStr,
          lines: locatedProblems.map(y => {
            let blockmlDataPath =
              cs.get<BlockmlConfig['blockmlData']>('blockmlData');

            blockmlDataPath = blockmlDataPath.endsWith('/')
              ? blockmlDataPath.slice(0, -1)
              : blockmlDataPath;

            let part = y.at.url.split(blockmlDataPath)[1];

            let partArray = part.split('/');

            partArray.shift();
            partArray.shift();

            let filPath = partArray.join('/');
            let fileName =
              partArray[partArray.length - 1] === x.fileName
                ? x.fileName
                : `${partArray[partArray.length - 1]} <-- ${x.fileName}`;

            let line = {
              line: y.at.range.start.line + 1,
              message:
                locatedProblems.length === problems.length
                  ? y.message
                  : undefined,
              name: fileName,
              path: filPath
            };

            return line;
          })
        })
      );
      return;
    }

    x.malloyModel = wrapResult.data;

    let malloyModelDef: MalloyModelDef = x.malloyModel._modelDef;

    // export type SourceDef = TableSourceDef | SQLSourceDef | QuerySourceDef | QueryResultDef | FinalizeSourceDef | NestSourceDef | CompositeSourceDef;

    let sourceDef: MalloySourceDef = malloyModelDef.contents[
      x.source
    ] as MalloySourceDef;

    // fse.writeFileSync(
    //   `${x.source}-source-def.json`,
    //   JSON.stringify(sourceDef, null, 2),
    //   'utf-8'
    // );

    let modelInfo: MalloyModelInfo = modelDefToModelInfo(malloyModelDef);

    let projectConnection = item.connections.find(
      c => c.connectionId === sourceDef.connection
    );

    x.connectionId = projectConnection.connectionId;
    x.connectionType = projectConnection.type;

    x.valueWithSourceInfo = modelInfo.entries.find(
      entry => entry.kind === 'source' && entry.name === x.source
    ) as ModelEntryValueWithSource;

    if (errorsOnStart === item.errors.length) {
      newMods.push(x);
    }
  });

  log(cs, caller, func, structId, 'out_errors.log', item.errors);
  log(cs, caller, func, structId, 'out_mods.log', newMods);

  return Result.succeed(newMods);
}
