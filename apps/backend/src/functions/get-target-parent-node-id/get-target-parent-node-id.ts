import { getUserFolderNodeId } from '#backend/functions/get-target-parent-node-id/get-user-folder-node-id/get-user-folder-node-id';
import { getUnitFolderPath } from '#common/functions/get-unit-folder-path/get-unit-folder-path';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Space } from '#common/types/blockml/parts/space';

export function getTargetParentNodeId(item: {
  projectId: string;
  mproveDirValue: string;
  userAlias: string;
  space: string | null | undefined;
  spaces: Space[];
  targetFolder: string;
}): string {
  let { projectId, mproveDirValue, userAlias, space, spaces, targetFolder } =
    item;

  let selectedSpace: Space = spaces.find(x => x.space === space);

  let parentNodeId: string = isUndefined(selectedSpace)
    ? getUserFolderNodeId({
        projectId: projectId,
        mproveDirValue: mproveDirValue,
        userAlias: userAlias
      })
    : selectedSpace.filePath.split('/').slice(0, -1).join('/');

  let path: string = getUnitFolderPath({
    parentNodeId: parentNodeId,
    targetFolder: targetFolder,
    spaces: spaces
  });

  return path;
}
