import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BlockmlConfig } from '#blockml/config/blockml-config';
import type { Caller } from '#common/types/blockml/diagnostics/caller';
import type { FilePartSpace } from '#common/types/blockml/parts/internal/file-part-space';
import type { FileSpace } from '#common/types/blockml/parts/internal/file-space';
import { buildSpaceAccessRoles } from './build-space-access-roles/build-space-access-roles';
import { buildSpaceFullTitles } from './build-space-full-titles/build-space-full-titles';
import { makeFilePartSpaces } from './make-file-part-spaces/make-file-part-spaces';

export function buildSpace(item: {
  spaces: FileSpace[];
  spacesRoot: string;
  errors: BmError[];
  structId: string;
  caller: Caller;
  cs: ConfigService<BlockmlConfig>;
}): Result.Result<FilePartSpace[], never> {
  return Result.pipe(
    Result.succeed(item),
    Result.bind('filePartSpaces', v =>
      makeFilePartSpaces({
        spaces: v.spaces,
        spacesRoot: v.spacesRoot,
        errors: v.errors,
        structId: v.structId,
        caller: v.caller,
        cs: v.cs
      })
    ),
    Result.bind('fullTitleSpaces', v =>
      buildSpaceFullTitles({
        spaces: v.filePartSpaces,
        errors: v.errors,
        structId: v.structId,
        caller: v.caller,
        cs: v.cs
      })
    ),
    Result.andThen(v =>
      buildSpaceAccessRoles({
        spaces: v.fullTitleSpaces,
        errors: v.errors,
        structId: v.structId,
        caller: v.caller,
        cs: v.cs
      })
    )
  );
}
