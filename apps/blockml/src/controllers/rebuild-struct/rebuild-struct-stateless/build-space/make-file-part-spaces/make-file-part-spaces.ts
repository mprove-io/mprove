import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BlockmlConfig } from '#blockml/config/blockml-config';
import { log } from '#blockml/functions/log/log';
import { MPROVE_USERS_FOLDER } from '#common/constants/top';
import type { Caller } from '#common/types/blockml/diagnostics/caller';
import type { Func } from '#common/types/blockml/diagnostics/func';
import type { FileExtension } from '#common/types/blockml/parts/file/file-extension';
import type { FileParameter } from '#common/types/blockml/parts/file/file-parameter';
import type { FilePartSpace } from '#common/types/blockml/parts/internal/file-part-space';
import type { FileSpace } from '#common/types/blockml/parts/internal/file-space';

let func: Func = 'extra/make-file-part-spaces';

export function makeFilePartSpaces(item: {
  spaces: FileSpace[];
  spacesRoot: string;
  errors: BmError[];
  structId: string;
  caller: Caller;
  cs: ConfigService<BlockmlConfig>;
}): Result.Result<FilePartSpace[], never> {
  let { cs, ...logItem } = item;

  let { caller, structId, spacesRoot, errors } = item;

  log(cs, caller, func, structId, 'input.log', logItem);

  let byFolder: Map<string, FileSpace> = new Map();

  item.spaces.forEach(fileSpace => {
    let { filePath, fileName, space, space_line_num: line } = fileSpace;

    let parts: string[] = filePath.split('/');

    let folderPath: string = parts.slice(0, -1).join('/');

    let parentFolderName: string = parts.at(-2);

    let actualFileName: string = parts.at(-1);

    let isUserFolder: boolean = parts.includes(MPROVE_USERS_FOLDER);

    if (!folderPath.startsWith(spacesRoot) || isUserFolder) {
      errors.push(
        new BmError({
          title: 'WRONG_SPACE_PLACEMENT',
          message: `.space files must be inside a space folder under "${spacesRoot}"`,
          lines: [{ line: line, name: fileName, path: filePath }]
        })
      );
    } else if (actualFileName !== space + ('.space' satisfies FileExtension)) {
      errors.push(
        new BmError({
          title: 'WRONG_SPACE_NAME',
          message: `filename ${actualFileName} does not match "${'space' satisfies FileParameter}: ${space}"`,
          lines: [{ line: line, name: fileName, path: filePath }]
        })
      );
    } else if (parentFolderName !== space) {
      errors.push(
        new BmError({
          title: 'WRONG_SPACE_PARENT_FOLDER_NAME',
          message: `parent folder ${parentFolderName} does not match "${'space' satisfies FileParameter}: ${space}"`,
          lines: [{ line: line, name: fileName, path: filePath }]
        })
      );
    } else {
      byFolder.set(folderPath, fileSpace);
    }
  });

  let folderNamePattern: RegExp = /^[a-z][a-z0-9_]*$/;

  let invalidFolderPathSet: Set<string> = new Set();

  let spaces: FilePartSpace[] = [];

  byFolder.forEach((fileSpace, folderPath) => {
    let parts: string[] = folderPath.slice(spacesRoot.length).split('/');

    let ancestorSpaces: string[] = [];

    let isValid = true;

    parts.forEach((part, index) => {
      let prefix: string[] = parts.slice(0, index + 1);

      let path: string = spacesRoot + prefix.join('/');

      if (!folderNamePattern.test(part)) {
        invalidFolderPathSet.add(path);

        isValid = false;
      }

      if (path !== folderPath && byFolder.has(path)) {
        ancestorSpaces.push(prefix.join('.'));
      }
    });

    if (isValid) {
      let name: string = parts.join('.');

      spaces.push({
        ...fileSpace,
        name: name,
        space: name,
        ancestorSpaces: ancestorSpaces,
        fileExt: '.space'
      });
    }
  });

  invalidFolderPathSet.forEach(path => {
    errors.push(
      new BmError({
        title: 'INVALID_SPACE_FOLDER_NAME',
        message: `Folder "${path}" must use lowercase snake_case (a-z, 0-9, _) and start with a letter`,
        lines: []
      })
    );
  });

  spaces.sort((a, b) => a.space.localeCompare(b.space));

  log(cs, caller, func, structId, 'out_errors.log', errors);

  log(cs, caller, func, structId, 'out_spaces.log', spaces);

  return Result.succeed(spaces);
}
