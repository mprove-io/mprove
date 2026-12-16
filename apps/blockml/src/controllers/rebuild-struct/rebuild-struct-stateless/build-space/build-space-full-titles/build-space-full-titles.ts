import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BlockmlConfig } from '#blockml/config/blockml-config';
import { log } from '#blockml/functions/log/log';
import { capitalizeFirstLetter } from '#common/functions/capitalize-first-letter/capitalize-first-letter';
import type { Caller } from '#common/types/blockml/diagnostics/caller';
import type { Func } from '#common/types/blockml/diagnostics/func';

import type { FilePartSpace } from '#common/types/blockml/parts/internal/file-part-space';

let func: Func = 'build-spaces/build-space-full-titles';

export function buildSpaceFullTitles(item: {
  spaces: FilePartSpace[];
  errors: BmError[];
  structId: string;
  caller: Caller;
  cs: ConfigService<BlockmlConfig>;
}): Result.Result<FilePartSpace[], never> {
  let { cs, ...logItem } = item;

  let { caller, structId } = item;

  log(cs, caller, func, structId, 'input.log', logItem);

  let titleBySpace: Map<string, string> = new Map(
    item.spaces.map(space => [
      space.space,
      capitalizeFirstLetter(space.title || space.space.split('.').at(-1))
    ])
  );

  item.spaces.forEach(space => {
    space.fullTitle = [...space.ancestorSpaces, space.space]
      .map(id => titleBySpace.get(id))
      .join(' - ');
  });

  log(cs, caller, func, structId, 'out_errors.log', item.errors);

  log(cs, caller, func, structId, 'out_spaces.log', item.spaces);

  return Result.succeed(item.spaces);
}
