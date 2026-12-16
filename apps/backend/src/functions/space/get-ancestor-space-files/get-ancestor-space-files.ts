import type { Space } from '#common/types/blockml/parts/space';
import type { DiskCatalogFile } from '#common/types/disk/parts/catalog/disk-catalog-file';

export function getAncestorSpaceFiles(item: {
  files: DiskCatalogFile[];
  units: DiskCatalogFile[];
  spaces: Space[];
}): DiskCatalogFile[] {
  let { files, units, spaces } = item;

  let paths: Set<string> = new Set(
    spaces
      .filter(space =>
        units.some(unit =>
          unit.fileNodeId.startsWith(
            space.filePath.slice(0, space.filePath.lastIndexOf('/') + 1)
          )
        )
      )
      .map(space => space.filePath)
  );

  let spaceFiles: DiskCatalogFile[] = files.filter(file =>
    paths.has(file.fileNodeId)
  );

  return spaceFiles;
}
