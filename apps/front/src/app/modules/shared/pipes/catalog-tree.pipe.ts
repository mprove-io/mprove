import { Pipe, type PipeTransform } from '@angular/core';
import {
  MY_SPACE_ID,
  PERSONAL_SPACE_ID,
  SHARED_SPACE_ID,
  UNCATEGORIZED_SPACE_ID
} from '#common/constants/top';
import type { SpaceFolderX } from '#common/types/backend/parts/space-folder-x';
import type { SpaceNodeX } from '#common/types/backend/parts/space-node-x';

const syntheticOrder: string[] = [
  MY_SPACE_ID,
  SHARED_SPACE_ID,
  PERSONAL_SPACE_ID,
  UNCATEGORIZED_SPACE_ID
];

type CatalogTree = {
  nodes: SpaceNodeX[];
  firstSpace?: SpaceFolderX;
};

@Pipe({ standalone: false, name: 'catalogTree' })
export class CatalogTreePipe implements PipeTransform {
  transform(item: { nodes: SpaceNodeX[] }): CatalogTree {
    let { nodes } = item;

    let synthetic: SpaceFolderX[] = [];

    let spaces: SpaceFolderX[] = [];

    let units: SpaceNodeX[] = [];

    nodes.forEach(node => {
      if (node.type === 'spaceUnit') {
        units.push(node);
      } else if (node.isSynthetic) {
        synthetic.push(node);
      } else {
        spaces.push(node);
      }
    });

    synthetic.sort(
      (a, b) => syntheticOrder.indexOf(a.id) - syntheticOrder.indexOf(b.id)
    );

    let tree: CatalogTree = {
      nodes: [...synthetic, ...units, ...spaces],
      firstSpace: spaces[0]
    };

    return tree;
  }
}
