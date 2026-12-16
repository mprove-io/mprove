import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Space } from '#common/types/blockml/parts/space';

export function getUnitFolderPath(item: {
  parentNodeId: string;
  targetFolder?: string;
  spaces: Space[];
}): string {
  let { parentNodeId, targetFolder, spaces } = item;

  // A conventional unit folder can itself declare a different space.
  let path: string = `${parentNodeId}/${targetFolder}`;

  let isChildSpace: boolean = spaces.some(
    space => space.filePath === `${path}/${targetFolder}.space`
  );

  let folderPath: string =
    isUndefined(targetFolder) || isChildSpace ? parentNodeId : path;

  return folderPath;
}
