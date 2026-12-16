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
  spacesDir: string;
  errors: BmError[];
  structId: string;
  caller: Caller;
  cs: ConfigService<BlockmlConfig>;
}): Result.Result<FilePartSpace[], never> {
  let { cs, ...logItem } = item;

  let { caller, structId, spacesDir, errors } = item;

  log(cs, caller, func, structId, 'input.log', logItem);

  let byFolder: Map<string, FileSpace> = new Map();

  item.spaces.forEach(fileSpace => {
    let { filePath, fileName, space, space_line_num: line } = fileSpace;

    let parts: string[] = filePath.split('/');

    let folderPath: string = parts.slice(0, -1).join('/');

    let parentFolderName: string = parts.at(-2);

    let actualFileName: string = parts.at(-1);

    let isUserFolder: boolean = parts.includes(MPROVE_USERS_FOLDER);

    if (!folderPath.startsWith(spacesDir) || isUserFolder) {
      errors.push(
        new BmError({
          title: 'WRONG_SPACE_PLACEMENT',
          message: `.space files must be inside a space folder under "${spacesDir}"`,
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

  let invalidFolderPathSet: Set<string> = new Set();

  let spacesById: Map<string, FilePartSpace[]> = new Map();

  byFolder.forEach((fileSpace, folderPath) => {
    let parts: string[] = folderPath.slice(spacesDir.length).split('/');

    let ancestorSpaces: string[] = [];

    let segments: string[] = [];

    // Resolve ancestry by the original path, never by a normalized prefix.
    parts.forEach((part, index) => {
      let path: string = spacesDir + parts.slice(0, index + 1).join('/');

      let isDeclared: boolean = byFolder.has(path);

      let segment: string = isDeclared
        ? part
        : part
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '');

      if (segment === '') {
        invalidFolderPathSet.add(path);
      }

      segments.push(segment);

      if (path !== folderPath && isDeclared) {
        ancestorSpaces.push(segments.join('.'));
      }
    });

    if (segments.includes('')) {
      return;
    }

    let name: string = segments.join('.');

    let candidates: FilePartSpace[] = spacesById.get(name) ?? [];

    candidates.push({
      ...fileSpace,
      name: name,
      space: name,
      ancestorSpaces: ancestorSpaces,
      fileExt: '.space'
    });

    spacesById.set(name, candidates);
  });

  invalidFolderPathSet.forEach(path => {
    errors.push(
      new BmError({
        title: 'INVALID_SPACE_FOLDER_NAME',
        message: `Folder "${path}" produces an empty space ID segment. Include an ASCII letter, digit or underscore.`,
        lines: []
      })
    );
  });

  let spaces: FilePartSpace[] = [];

  spacesById.forEach((candidates, id) => {
    if (candidates.length > 1) {
      errors.push(
        new BmError({
          title: 'DUPLICATE_SPACE_IDS',
          message: `Multiple declarations produce space ID "${id}". Rename one of the folders.`,
          lines: candidates.map(space => ({
            line: space.space_line_num,
            name: space.fileName,
            path: space.filePath
          }))
        })
      );

      return;
    }

    let space: FilePartSpace = candidates[0];

    if (
      space.ancestorSpaces.every(
        ancestor => spacesById.get(ancestor).length === 1
      )
    ) {
      spaces.push(space);
    }
  });

  spaces.sort((a, b) => a.space.localeCompare(b.space));

  log(cs, caller, func, structId, 'out_errors.log', errors);

  log(cs, caller, func, structId, 'out_spaces.log', spaces);

  return Result.succeed(spaces);
}
