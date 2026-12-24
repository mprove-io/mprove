import { DOUBLE_UNDERSCORE } from '#common/constants/top';

import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ModelNode } from '#common/types/blockml/parts/model/model-node';

import {
  type ExtractTreeFieldsOutput,
  extractTreeFieldsRecursive
} from './extract-tree-fields-recursive/extract-tree-fields-recursive';
import { getLabel } from './get-label/get-label';

export function applyTreeDoubleUnderscore(item: {
  nodes: ModelNode[];
  fields: ModelField[];
}): ModelNode[] {
  let { nodes, fields } = item;

  let fieldById: Map<string, ModelField> = new Map(
    fields.map(field => [field.id, field])
  );

  let result: ExtractTreeFieldsOutput = extractTreeFieldsRecursive({
    nodes: nodes,
    fieldGroupNode: undefined
  });
  let treeNodes = result.nodes;

  result.treeFields.forEach(treeField => {
    let fieldNode = treeField.fieldNode;
    let fieldName = fieldNode.id.split('.').at(-1) ?? '';
    let treeParts = fieldName.split(DOUBLE_UNDERSCORE);
    let parentNode: ModelNode | undefined;

    let rootId = treeParts[0];
    let rootNode = treeNodes.find(node => node.id === rootId);
    let rootNodeIsDefined = isDefined(rootNode);

    if (!rootNodeIsDefined) {
      rootNode = {
        id: rootId,
        label: getLabel({ value: rootId }),
        description: undefined,
        hidden: false,
        required: false,
        isField: false,
        children: [],
        nodeClass: 'join'
      };
      treeNodes.push(rootNode);
    }

    parentNode = rootNode;

    let fieldGroupNodeIsDefined = isDefined(treeField.fieldGroupNode);
    if (fieldGroupNodeIsDefined) {
      let fieldGroupNodeId = `${rootId}.${treeField.fieldGroupNode.label}`;
      let fieldGroupNode = parentNode.children.find(
        node => node.id === fieldGroupNodeId
      );
      let isFieldGroupNodeExist: boolean = isDefined(fieldGroupNode);

      if (!isFieldGroupNodeExist) {
        fieldGroupNode = {
          ...treeField.fieldGroupNode,
          id: fieldGroupNodeId,
          children: []
        };
        parentNode.children.push(fieldGroupNode);
      }

      parentNode = fieldGroupNode;
    }

    let pathLabels: string[] = [rootNode.label];

    treeParts.slice(1, -1).forEach((treePart, index) => {
      let siblingNodes = parentNode?.children ?? [];
      let treePath = treeParts.slice(0, index + 2).join(DOUBLE_UNDERSCORE);
      let treeNodeId = `tree.${treePath}`;
      let treeNode = siblingNodes.find(node => node.id === treeNodeId);

      let treeNodeIsDefined = isDefined(treeNode);
      if (!treeNodeIsDefined) {
        treeNode = {
          id: treeNodeId,
          label: getLabel({ value: treePart }),
          description: undefined,
          hidden: false,
          required: false,
          isField: false,
          children: [],
          nodeClass: 'dimension'
        };
        siblingNodes.push(treeNode);
      }

      pathLabels.push(treeNode.label);

      parentNode = treeNode;
    });

    fieldNode.label = getLabel({ value: treeParts.at(-1) ?? '' });

    let field: ModelField = fieldById.get(fieldNode.id);

    if (isDefined(field)) {
      field.topLabel = pathLabels.join(' ');
      field.label = fieldNode.label;
    }

    let parentNodeIsDefined = isDefined(parentNode);
    if (parentNodeIsDefined) {
      parentNode.children.push(fieldNode);
    }
  });

  return treeNodes;
}
