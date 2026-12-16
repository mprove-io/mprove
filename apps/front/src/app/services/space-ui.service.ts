import { Injectable } from '@angular/core';
import { PERSONAL_SPACE_ID, SHARED_SPACE_ID } from '#common/constants/top';
import { makeSpaceUnits } from '#common/functions/make-space-units/make-space-units';
import type { SpaceFolder } from '#common/types/backend/parts/space-folder';
import type { SpaceFolderX } from '#common/types/backend/parts/space-folder-x';
import type { SpaceNode } from '#common/types/backend/parts/space-node';
import type { SpaceNodeX } from '#common/types/backend/parts/space-node-x';
import type { SpaceUnit } from '#common/types/backend/parts/space-unit';
import type { Space } from '#common/types/blockml/parts/space';
import { chartTypeIconPath } from '#front/app/constants/chart-type-icon-path';
import { matchSearchItems } from '#front/app/modules/shared/catalog-search/match-search-items';
import {
  CATALOG_SEARCH_PREVIEW_LIMIT,
  type SearchNode
} from '#front/app/modules/shared/catalog-search/search-node';
import { UnitsUiService } from './units-ui.service';

@Injectable({ providedIn: 'root' })
export class SpaceUiService {
  constructor(private unitsUiService: UnitsUiService) {}

  getExpansionPath(item: { space: string; spaces: Space[] }): string[] {
    let { space, spaces } = item;

    let path: string[] = [];

    if (
      [PERSONAL_SPACE_ID, SHARED_SPACE_ID].some(id =>
        space.startsWith(`${id}/`)
      )
    ) {
      let parts: string[] = space.split('/');

      path = parts.map((_, index) => parts.slice(0, index + 1).join('/'));
    } else {
      let selectedSpace: Space = spaces.find(
        candidate => candidate.space === space
      );

      path = selectedSpace ? [...selectedSpace.ancestorSpaces, space] : [space];
    }

    return path;
  }

  matchUnits(item: { nodes: SpaceNode[]; word: string }): SpaceUnit[] {
    let { nodes, word } = item;

    let units: SpaceUnit[] = makeSpaceUnits({ spaceNodes: nodes ?? [] });

    let matches: SpaceUnit[] = matchSearchItems({
      items: units,
      getSearchText: unit => `${unit.spaceFullTitle} ${unit.title}`,
      word: word
    });

    return matches;
  }

  makeSearchPreview(item: { nodes: SpaceNode[]; word: string }): SearchNode[] {
    let { nodes, word } = item;

    let matches: SpaceUnit[] = this.matchUnits({
      nodes: nodes,
      word: word
    }).slice(0, CATALOG_SEARCH_PREVIEW_LIMIT);

    let visibleNodes: SpaceNodeX[] = this.makeVisibleSpaceNodes({
      nodes: nodes,
      unitMatchedIds: new Set(matches.map(unit => unit.unitId))
    });

    let preview: SearchNode[] = this.toSearchNodesRecursive({
      nodes: visibleNodes
    });

    return preview;
  }

  private toSearchNodesRecursive(item: { nodes: SpaceNodeX[] }): SearchNode[] {
    let { nodes } = item;

    let searchNodes: SearchNode[] = nodes.map(node =>
      node.type === 'spaceFolder'
        ? {
            kind: 'folder',
            id: node.id,
            label: node.title,
            children: this.toSearchNodesRecursive({ nodes: node.children })
          }
        : {
            kind: 'result',
            id: node.unitId,
            label: node.title || node.unitId,
            iconPath: chartTypeIconPath[node.chartType]
          }
    );

    return searchNodes;
  }

  private spaceFolderToSpaceFolderX(item: {
    spaceFolder: SpaceFolder;
    children: SpaceNodeX[];
    isMatched?: boolean;
    isSelectedAncestor?: boolean;
  }): SpaceFolderX {
    let { spaceFolder, children, isMatched, isSelectedAncestor } = item;

    return {
      ...spaceFolder,
      children: children,
      isMatched: isMatched,
      isSelectedAncestor: isSelectedAncestor
    };
  }

  makeVisibleSpaceNodes(item: {
    nodes: SpaceNode[];
    unitMatchedIds?: Set<string>;
  }): SpaceNodeX[] {
    let { nodes, unitMatchedIds } = item;
    let visibleNodes: SpaceNodeX[] = [];

    (nodes ?? []).forEach(node => {
      if (node.type === 'spaceUnit') {
        let isUnitMatched =
          unitMatchedIds === undefined ? true : unitMatchedIds.has(node.unitId);

        if (isUnitMatched === true) {
          visibleNodes.push(
            this.unitsUiService.spaceUnitToSpaceUnitX({
              spaceUnit: node,
              isMatched: true
            })
          );
        }

        return;
      }

      let children = this.makeVisibleSpaceNodes({
        nodes: node.children ?? [],
        unitMatchedIds: unitMatchedIds
      });

      if (children.length > 0 || unitMatchedIds === undefined) {
        visibleNodes.push(
          this.spaceFolderToSpaceFolderX({
            spaceFolder: node,
            children: children,
            isMatched: true
          })
        );
      }
    });

    return visibleNodes;
  }

  markSelectedAncestors(item: {
    nodes: SpaceNodeX[];
    selectedUnitId: string;
  }): SpaceNodeX[] {
    let { nodes, selectedUnitId } = item;

    return nodes.map(node => {
      if (node.type === 'spaceUnit') {
        return node;
      }

      let children = this.markSelectedAncestors({
        nodes: node.children ?? [],
        selectedUnitId: selectedUnitId
      });

      let isSelectedAncestor = children.some(child =>
        child.type === 'spaceUnit'
          ? child.unitId === selectedUnitId
          : child.isSelectedAncestor === true
      );

      return this.spaceFolderToSpaceFolderX({
        spaceFolder: node,
        children: children,
        isMatched: node.isMatched,
        isSelectedAncestor: isSelectedAncestor
      });
    });
  }

  flattenFavoriteSpaceNodes(item: { nodes: SpaceNodeX[] }): SpaceNodeX[] {
    let { nodes } = item;

    return nodes.reduce((acc: SpaceNodeX[], node) => {
      if (node.type === 'spaceUnit') {
        if (node.isFavorite === true) {
          acc.push(
            this.unitsUiService.spaceUnitToSpaceUnitX({
              spaceUnit: node,
              isMatched: true
            })
          );
        }

        return acc;
      }

      let children = this.flattenFavoriteSpaceNodes({
        nodes: node.children ?? []
      });

      acc.push(...children);

      return acc;
    }, []);
  }
}
