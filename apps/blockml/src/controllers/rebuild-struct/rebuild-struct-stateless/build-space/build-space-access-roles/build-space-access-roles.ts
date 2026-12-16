import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import type { BmError } from '#blockml/classes/bm-error/bm-error';
import type { BlockmlConfig } from '#blockml/config/blockml-config';
import { log } from '#blockml/functions/log/log';
import { makeAccessRolesCombined } from '#common/functions/make-access-roles-combined/make-access-roles-combined';
import type { Caller } from '#common/types/blockml/diagnostics/caller';
import type { Func } from '#common/types/blockml/diagnostics/func';
import type { FilePartSpace } from '#common/types/blockml/parts/internal/file-part-space';
import type { AccessRoleCombined } from '#common/types/shared/access-role-combined';

let func: Func = 'build-spaces/build-space-access-roles';

export function buildSpaceAccessRoles(item: {
  spaces: FilePartSpace[];
  errors: BmError[];
  structId: string;
  caller: Caller;
  cs: ConfigService<BlockmlConfig>;
}): Result.Result<FilePartSpace[], never> {
  let { cs, ...logItem } = item;

  let { caller, structId } = item;

  log(cs, caller, func, structId, 'input.log', logItem);

  let spaceById: Map<string, FilePartSpace> = new Map(
    item.spaces.map(space => [space.space, space])
  );

  item.spaces.forEach(space => {
    let accessRolesInherited: AccessRoleCombined[] = [...space.ancestorSpaces]
      .reverse()
      .flatMap(id =>
        (spaceById.get(id).access_roles ?? []).map(role => ({
          role: role,
          isDirect: false
        }))
      );

    space.accessRolesCombined = makeAccessRolesCombined({
      accessRoles: space.access_roles ?? [],
      accessRolesInherited: accessRolesInherited
    });
  });

  log(cs, caller, func, structId, 'out_errors.log', item.errors);

  log(cs, caller, func, structId, 'out_spaces.log', item.spaces);

  return Result.succeed(item.spaces);
}
