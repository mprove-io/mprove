import { Result } from '@praha/byethrow';
import fse from 'fs-extra';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { GetMproveDirError } from '#common/types/node-common/function-errors/get-mprove-dir-error';
import { extractMproveDir } from '#node-common/functions/extract-mprove-dir/extract-mprove-dir';
import { readFileCheckSize } from '#node-common/functions/read-file-check-size/read-file-check-size';

export async function getMproveDir(item: {
  dir: string;
  configPath: string;
}): Result.ResultAsync<string | undefined, GetMproveDirError> {
  let isConfigPathExist: boolean = await fse.pathExists(item.configPath);

  if (isConfigPathExist === false) {
    return Result.succeed(undefined);
  }

  let configStat: fse.Stats = await fse.stat(item.configPath);

  if (configStat.isFile() === false) {
    return Result.succeed(undefined);
  }

  return Result.pipe(
    Result.succeed(item),
    Result.bind('configFile', v =>
      readFileCheckSize({
        filePath: v.configPath,
        getStat: false
      })
    ),
    Result.andThen(async v => {
      let mproveDir: string = extractMproveDir({
        dir: v.dir,
        content: v.configFile.content
      });

      if (isUndefined(mproveDir) || mproveDir === v.dir) {
        return Result.succeed(mproveDir);
      }

      let isDirPathExist: boolean = await fse.pathExists(mproveDir);

      if (isDirPathExist === false) {
        return Result.succeed(undefined);
      }

      let stat: fse.Stats = await fse.stat(mproveDir);

      if (stat.isDirectory() === false) {
        return Result.succeed(undefined);
      }

      return Result.succeed(mproveDir);
    })
  );
}
