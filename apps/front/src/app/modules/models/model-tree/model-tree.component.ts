import {
  IActionMapping,
  TreeComponent,
  TreeNode
} from '@ali-hm/angular-tree-component';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Output,
  ViewChild
} from '@angular/core';
import uFuzzy from '@leeoniya/ufuzzy';
import { combineLatest } from 'rxjs';
import { take, tap } from 'rxjs/operators';
import { TRIPLE_UNDERSCORE } from '#common/constants/top';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { setChartFields } from '#common/functions/set-chart-fields/set-chart-fields';
import { setChartTitleOnSelectChange } from '#common/functions/set-chart-title-on-select-change/set-chart-title-on-select-change';
import { sortChartFieldsOnSelectChange } from '#common/functions/sort-chart-fields-on-select-change/sort-chart-fields-on-select-change';
import { sortFieldsOnSelectChange } from '#common/functions/sort-fields-on-select-change/sort-fields-on-select-change';
import type { ChartX } from '#common/types/backend/parts/chart/chart-x';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { ModelTreeLevel } from '#common/types/backend/parts/ui/model-tree-level';
import type { FieldClass } from '#common/types/blockml/parts/field/field-class';
import type { FieldResult } from '#common/types/blockml/parts/field/field-result';
import type { Filter } from '#common/types/blockml/parts/filter/filter';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { FractionControl } from '#common/types/blockml/parts/fraction/fraction-control';
import type { FractionLogic } from '#common/types/blockml/parts/fraction/fraction-logic';
import type { FractionSubTypeOption } from '#common/types/blockml/parts/fraction/fraction-sub-type-option';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ModelNode } from '#common/types/blockml/parts/model/model-node';
import type { ModelNodeIdSuffix } from '#common/types/blockml/parts/model/model-node-id-suffix';
import type { ModelNodeLabel } from '#common/types/blockml/parts/model/model-node-label';
import type { ModelNodeExtra } from '#common/types/front/model/model-node-extra';
import { getFractionTypeForAny } from '#front/app/functions/get-fraction-type-for-any';
import { ChartQuery } from '#front/app/queries/chart.query';
import { ModelQuery, ModelState } from '#front/app/queries/model.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ChartService } from '#front/app/services/chart.service';
import { MconfigService } from '#front/app/services/mconfig.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { StructService } from '#front/app/services/struct.service';
import { UiService } from '#front/app/services/ui.service';

const selectableFieldClasses = [
  'dimension',
  'measure',
  'calculation'
] satisfies FieldClass[];

@Component({
  standalone: false,
  selector: 'm-model-tree',
  templateUrl: './model-tree.component.html',
  styleUrls: ['model-tree.component.scss']
})
export class ModelTreeComponent implements AfterViewInit {
  readonly selectableFieldClasses: FieldClass[] = selectableFieldClasses;
  readonly expandableFieldClasses: FieldClass[] = [
    'join',
    'dimension',
    'measure',
    'calculation'
  ];
  readonly fieldClassDimension: FieldClass = 'dimension';
  readonly fieldClassMeasure: FieldClass = 'measure';
  readonly fieldClassCalculation: FieldClass = 'calculation';
  readonly fieldClassFilter: FieldClass = 'filter';
  readonly fieldClassInfo: FieldClass = 'info';

  readonly fieldResultString: FieldResult = 'string';

  nodesExtra: ModelNodeExtra[] = [];

  @Output()
  expandFilters = new EventEmitter();

  chart: ChartX;
  chart$ = this.chartQuery.select().pipe(
    tap(x => {
      this.chart = x;
    })
  );

  model: ModelState;
  mconfig: MconfigX;
  modelTreeLevels: ModelTreeLevel = 'FlatTime';

  nodesExtra$ = combineLatest([
    this.modelQuery.select(),
    this.chartQuery.select(),
    this.uiQuery.modelTreeLevels$,
    this.uiQuery.searchSchemaWord$
  ]).pipe(
    tap(
      ([model, chart, modelTreeLevels, searchSchemaWord]: [
        ModelState,
        ChartX,
        ModelTreeLevel,
        string
      ]) => {
        this.model = model;
        this.mconfig = chart.tiles[0].mconfig;
        this.modelTreeLevels = modelTreeLevels;

        this.makeNodesExtra({ searchSchemaWord: searchSchemaWord });
        this.cd.detectChanges();
      }
    )
  );

  actionMapping: IActionMapping = {
    mouse: {}
  };

  treeOptions = {
    actionMapping: this.actionMapping,
    displayField: 'label'
  };

  @ViewChild('itemsTree') itemsTree: TreeComponent;

  constructor(
    private modelQuery: ModelQuery,
    private cd: ChangeDetectorRef,
    private chartQuery: ChartQuery,
    private uiQuery: UiQuery,
    private uiService: UiService,
    private structService: StructService,
    private mconfigService: MconfigService,
    private chartService: ChartService,
    private navigateService: NavigateService
  ) {}

  ngAfterViewInit() {
    setTimeout(() => {
      this.filterHidden();
    }, 0);
  }

  treeOnInitialized() {
    if (this.model.nodes.length === 0) {
      return;
    }
  }

  treeOnUpdateData() {
    if (this.model.nodes.length === 0) {
      return;
    }
  }

  getFieldRowClasses(
    item:
      | { node: ModelNodeExtra; flatIndex: number }
      | { node: ModelNodeExtra; treeNode: TreeNode }
  ): string[] {
    let { node } = item;

    let classes: string[] =
      node.isField === false ? ['mr-5', 'pl-3'] : ['pr-3'];

    if (
      node.required === false &&
      this.expandableFieldClasses.includes(node.nodeClass)
    ) {
      classes.push('hover:bg-s100');
    }

    if (!this.hasFieldSelectionBorder({ node: node })) {
      return classes;
    }

    let previousNode: ModelNodeExtra =
      'treeNode' in item
        ? item.treeNode.findPreviousNode(true)?.data
        : this.nodesExtra[item.flatIndex - 1];

    let nextNode: ModelNodeExtra =
      'treeNode' in item
        ? item.treeNode.findNextNode(true, true)?.data
        : this.nodesExtra[item.flatIndex + 1];

    classes.push('model-field-selection');

    if (!this.hasFieldSelectionBorder({ node: previousNode })) {
      classes.push('model-field-selection-start');
    }

    if (!this.hasFieldSelectionBorder({ node: nextNode })) {
      classes.push('model-field-selection-end');
    }

    return classes;
  }

  private hasFieldSelectionBorder(item: { node?: ModelNodeExtra }): boolean {
    let { node } = item;

    let isFieldSelectionBorder: boolean =
      node?.isSelected === true &&
      node.required === false &&
      this.expandableFieldClasses.includes(node.nodeClass);

    return isFieldSelectionBorder;
  }

  flatNodeOnClick(nodeData: ModelNodeExtra) {
    if (nodeData.nodeClass === 'filter' || nodeData.nodeClass === 'info') {
      return;
    }

    if (
      nodeData.isField === true &&
      (nodeData.required === false ||
        nodeData.isSelected === false ||
        selectableFieldClasses.findIndex(
          candidate => candidate === nodeData?.nodeClass
        ) < 0)
    ) {
      this.selectField(nodeData);
    }
  }

  nestedNodeOnClick(node: TreeNode) {
    if (
      node.data.nodeClass === ('filter' satisfies FieldClass) ||
      node.data.nodeClass === ('info' satisfies FieldClass)
    ) {
      return;
    }

    node.toggleActivated();

    if (node.data.isField === false && node.hasChildren === true) {
      node.toggleExpanded();
    } else if (
      node.data.isField === true &&
      (node.data.required === false ||
        node.data.isSelected === false ||
        selectableFieldClasses.indexOf(node.data?.nodeClass) < 0)
    ) {
      this.selectField(node.data);
    }
  }

  selectField(nodeData: ModelNodeExtra) {
    let newMconfig = this.structService.makeMconfig();

    if (this.model.type === 'Malloy') {
      let { queryOperationType, sortFieldId, desc } = sortFieldsOnSelectChange({
        mconfig: newMconfig,
        selectFieldId: nodeData.id,
        modelFields: this.model.fields,
        mconfigFields: this.mconfig.fields
      });

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId,
        queryOperation: {
          type: queryOperationType,
          fieldId: nodeData.id,
          sortFieldId: sortFieldId,
          desc: desc,
          timezone: newMconfig.timezone
        }
      });
    } else {
      if (nodeData.isSelected === true) {
        newMconfig = this.mconfigService.removeField({
          newMconfig,
          fieldId: nodeData.id
        });
      } else {
        newMconfig.select = [...newMconfig.select, nodeData.id];
      }

      let fields: ModelField[];
      this.modelQuery.fields$
        .pipe(
          tap(x => (fields = x)),
          take(1)
        )
        .subscribe();

      newMconfig = setChartTitleOnSelectChange({
        mconfig: newMconfig,
        fields: fields
      });

      newMconfig = setChartFields({
        mconfig: newMconfig,
        fields: fields
      });

      newMconfig = sortChartFieldsOnSelectChange({
        mconfig: newMconfig,
        fields: fields
      });

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId
      });
    }
  }

  filterField(node: TreeNode, event: MouseEvent) {
    event.stopPropagation();

    let newMconfig = this.structService.makeMconfig();

    if (node.data.isFiltered === true) {
      let filterIndex = newMconfig.filters.findIndex(
        filt => filt.fieldId === node.data.id
      );

      newMconfig.filters = [
        ...newMconfig.filters.slice(0, filterIndex),
        ...newMconfig.filters.slice(filterIndex + 1)
      ];
    } else {
      let newFraction: Fraction;

      if (newMconfig.modelType === 'Store') {
        let field = this.model.fields.find(x => x.id === node.data.id);

        let storeFilter =
          field.fieldClass === 'filter'
            ? this.model.storeContent.fields.find(f => f.name === field.id)
            : undefined;

        let storeResultFraction =
          field.fieldClass === 'filter'
            ? undefined
            : this.model.storeContent.results.find(
                r => r.result === field.result
              ).fraction_types[0];

        let logicGroup: FractionLogic = isUndefined(storeResultFraction)
          ? undefined
          : 'OR';

        let storeFractionSubTypeOptions = isUndefined(storeResultFraction)
          ? []
          : this.model.storeContent.results
              .find(r => r.result === field.result)
              .fraction_types.map(ft => {
                let options = [];

                let optionOr: FractionSubTypeOption = {
                  logicGroup: 'OR',
                  typeValue: ft.type,
                  value: `${'OR' satisfies FractionLogic}${TRIPLE_UNDERSCORE}${ft.type}`,
                  label: ft.label
                };
                options.push(optionOr);

                let optionAndNot: FractionSubTypeOption = {
                  logicGroup: 'AND_NOT',
                  value: `${'AND_NOT' satisfies FractionLogic}${TRIPLE_UNDERSCORE}${ft.type}`,
                  typeValue: ft.type,
                  label: ft.label
                };
                options.push(optionAndNot);

                return options;
              })
              .flat()
              .sort((a, b) => {
                if (a.logicGroup === b.logicGroup) return 0;
                return a.logicGroup === 'OR' ? -1 : 1;
              });

        newFraction = {
          meta: storeResultFraction?.meta,
          operator: isUndefined(logicGroup)
            ? undefined
            : logicGroup === 'OR'
              ? 'Or'
              : 'And',
          logicGroup: logicGroup,
          brick: undefined,
          parentBrick: undefined,
          type: 'StoreFraction',
          storeResult: field.result,
          storeFractionSubTypeOptions: storeFractionSubTypeOptions,
          storeFractionSubType: storeResultFraction?.type,
          storeFractionSubTypeLabel: isDefined(storeResultFraction?.type)
            ? storeFractionSubTypeOptions.find(
                k => k.typeValue === storeResultFraction?.type
              ).label
            : storeResultFraction?.type,
          storeFractionLogicGroupWithSubType:
            isDefined(logicGroup) && isDefined(storeResultFraction?.type)
              ? `${logicGroup}${TRIPLE_UNDERSCORE}${storeResultFraction.type}`
              : undefined,
          controls: isUndefined(storeResultFraction)
            ? storeFilter.fraction_controls.map(control => {
                let newControl: FractionControl = {
                  options: control.options,
                  value: control.value,
                  label: control.label,
                  required: control.required,
                  name: control.name,
                  controlClass: control.controlClass,
                  isMetricsDate: control.isMetricsDate
                };
                return newControl;
              })
            : this.model.storeContent.results
                .find(r => r.result === field.result)
                .fraction_types[0].controls.map(control => {
                  let newControl: FractionControl = {
                    options: control.options,
                    value: control.value,
                    label: control.label,
                    required: control.required,
                    name: control.name,
                    controlClass: control.controlClass,
                    isMetricsDate: control.isMetricsDate
                  };
                  return newControl;
                })
        };
      } else {
        newFraction = {
          brick: 'any',
          parentBrick: 'any',
          operator: 'Or',
          type: getFractionTypeForAny({ result: node.data.fieldResult })
        };
      }

      let newFilter: Filter = {
        fieldId: node.data.id,
        fractions: [newFraction]
      };

      newMconfig.filters = [...newMconfig.filters, newFilter].sort((a, b) =>
        a.fieldId > b.fieldId ? 1 : b.fieldId > a.fieldId ? -1 : 0
      );

      this.expandFilters.emit();
    }

    this.chartService.editChart({
      mconfig: newMconfig,
      isDraft: this.chart.draft,
      chartId: this.chart.chartId
    });
  }

  makeNodesExtra(item: { searchSchemaWord: string }) {
    let { searchSchemaWord } = item;

    let nestedNodes = this.model.nodes.map(topNode => {
      topNode.children.map(middleNode => {
        middleNode.children.map(leafNode => this.updateNodeExtra(leafNode));
        return this.updateNodeExtra(middleNode);
      });
      return this.updateNodeExtra(topNode);
    });

    let flatNodes: ModelNodeExtra[] = [];

    let flatNodesFilters: ModelNodeExtra[] = [];
    let flatNodesDimensions: ModelNodeExtra[] = [];
    let flatNodesMeasures: ModelNodeExtra[] = [];
    let flatNodesCalculations: ModelNodeExtra[] = [];

    if (
      this.modelTreeLevels === 'Flat' ||
      this.modelTreeLevels === 'FlatTime'
    ) {
      nestedNodes.forEach(topNode => {
        topNode.children.forEach(middleNode => {
          middleNode.joinLabel = topNode.label;

          if (middleNode.children.length > 0) {
            middleNode.children.forEach(leafNode => {
              leafNode.joinLabel = topNode.label;
              leafNode.timeLabel = middleNode.label;

              if (this.modelTreeLevels === 'FlatTime') {
                if (leafNode.nodeClass === 'filter') {
                  flatNodesFilters.push(leafNode);
                } else if (leafNode.nodeClass === 'dimension') {
                  flatNodesDimensions.push(leafNode);
                } else if (leafNode.nodeClass === 'measure') {
                  flatNodesMeasures.push(leafNode);
                } else if (leafNode.nodeClass === 'calculation') {
                  flatNodesCalculations.push(leafNode);
                }
              }
            });

            if (this.modelTreeLevels === 'Flat') {
              flatNodesDimensions.push(middleNode);
            }
          } else {
            if (middleNode.nodeClass === 'filter') {
              flatNodesFilters.push(middleNode);
            } else if (middleNode.nodeClass === 'dimension') {
              flatNodesDimensions.push(middleNode);
            } else if (middleNode.nodeClass === 'measure') {
              flatNodesMeasures.push(middleNode);
            } else if (middleNode.nodeClass === 'calculation') {
              flatNodesCalculations.push(middleNode);
            }
          }
        });
      });

      if (flatNodesMeasures.length > 0) {
        flatNodes.push({
          id: `${'measures' satisfies ModelNodeIdSuffix}`,
          label: 'Measures' satisfies ModelNodeLabel,
          description: undefined,
          hidden: false,
          required: false,
          isField: false,
          children: [],
          nodeClass: 'info',
          isSelected: false,
          isFiltered: false
        });

        flatNodes = [...flatNodes, ...flatNodesMeasures];
      }

      if (flatNodesCalculations.length > 0) {
        flatNodes.push({
          id: `${'calculations' satisfies ModelNodeIdSuffix}`,
          label: 'Calculations' satisfies ModelNodeLabel,
          description: undefined,
          hidden: false,
          required: false,
          isField: false,
          children: [],
          nodeClass: 'info',
          isSelected: false,
          isFiltered: false
        });

        flatNodes = [...flatNodes, ...flatNodesCalculations];
      }

      if (flatNodesDimensions.length > 0) {
        flatNodes.push({
          id: `${'dimensions' satisfies ModelNodeIdSuffix}`,
          label: 'Dimensions' satisfies ModelNodeLabel,
          description: undefined,
          hidden: false,
          required: false,
          isField: false,
          children: [],
          nodeClass: 'info',
          isSelected: false,
          isFiltered: false
        });

        flatNodes = [...flatNodes, ...flatNodesDimensions];
      }

      if (flatNodesFilters.length > 0) {
        flatNodes.push({
          id: `${'filters' satisfies ModelNodeIdSuffix}`,
          label: 'Filter-only fields' satisfies ModelNodeLabel,
          description: undefined,
          hidden: false,
          required: false,
          isField: false,
          children: [],
          nodeClass: 'info',
          isSelected: false,
          isFiltered: false
        });

        flatNodes = [...flatNodes, ...flatNodesFilters];
      }
    }

    if (this.modelTreeLevels === 'Nested') {
      nestedNodes.forEach(topNode => {
        topNode.children.forEach(middleNode => {
          middleNode.joinLabel = topNode.label;

          if (middleNode.children.length > 0) {
            middleNode.children.forEach(leafNode => {
              leafNode.joinLabel = topNode.label;
              leafNode.timeLabel = middleNode.label;
            });
          }
        });
      });
    }

    let nestedFlatTimeNodes: ModelNodeExtra[];

    if (this.modelTreeLevels === 'NestedFlatTime') {
      nestedFlatTimeNodes = makeCopy(nestedNodes);

      nestedFlatTimeNodes.forEach(topNode => {
        let newTopNodeChildren: ModelNodeExtra[] = [];

        topNode.children.forEach(middleNode => {
          middleNode.joinLabel = topNode.label;

          if (middleNode.children.length > 0) {
            middleNode.children.forEach(leafNode => {
              leafNode.joinLabel = topNode.label;

              leafNode.timeLabel = middleNode.label;

              newTopNodeChildren.push(leafNode);
            });
          } else {
            newTopNodeChildren.push(middleNode);
          }

          topNode.children = newTopNodeChildren;
        });
      });
    }

    let nodesExtra: ModelNodeExtra[] = this.sortFieldFoldersFirstRecursive({
      nodes:
        this.modelTreeLevels === 'Flat' || this.modelTreeLevels === 'FlatTime'
          ? flatNodes
          : this.modelTreeLevels === 'NestedFlatTime'
            ? nestedFlatTimeNodes
            : nestedNodes
    });

    if (isDefinedAndNotEmpty(searchSchemaWord)) {
      let filteredNodesExtra: ModelNodeExtra[] = makeCopy(nodesExtra);

      filteredNodesExtra = filteredNodesExtra.filter(aNode => {
        let aCheck = false;

        if (aNode.children?.length > 0) {
          aCheck = true;

          aNode.children = aNode.children.filter(bNode => {
            let bCheck = false;

            if (bNode.children?.length > 0) {
              bCheck = true;
              bNode.children = bNode.children.filter(cNode => {
                return (
                  cNode.isField === false ||
                  this.fieldSearchFn({
                    term: searchSchemaWord,
                    label: cNode.label,
                    timeLabel: cNode.timeLabel,
                    joinLabel: cNode.joinLabel
                  })
                );
              });
            }

            return bCheck === true
              ? bNode.children.length > 0
              : bNode.isField === false ||
                  this.fieldSearchFn({
                    term: searchSchemaWord,
                    label: bNode.label,
                    timeLabel: bNode.timeLabel,
                    joinLabel: bNode.joinLabel
                  });
          });
        }

        return aCheck === true &&
          (this.modelTreeLevels === 'Flat' ||
            this.modelTreeLevels === 'FlatTime')
          ? aNode.children.length > 0
          : aCheck === true
            ? aNode.children.filter(x => x.nodeClass !== 'info').length > 0
            : aNode.isField === false ||
              this.fieldSearchFn({
                term: searchSchemaWord,
                label: aNode.label,
                timeLabel: aNode.timeLabel,
                joinLabel: aNode.joinLabel
              });
      });

      this.nodesExtra = filteredNodesExtra;
    } else {
      this.nodesExtra = nodesExtra;
    }
  }

  private sortFieldFoldersFirstRecursive(item: {
    nodes: ModelNodeExtra[];
  }): ModelNodeExtra[] {
    let { nodes } = item;

    let sortedNodes: ModelNodeExtra[] = [];

    let folders: ModelNodeExtra[] = [];

    let fields: ModelNodeExtra[] = [];

    nodes.forEach(node => {
      if (node.nodeClass === 'info') {
        sortedNodes.push(...folders, ...fields, node);

        folders = [];
        fields = [];
      } else if (node.children?.length > 0) {
        folders.push({
          ...node,
          children: this.sortFieldFoldersFirstRecursive({
            nodes: node.children
          })
        });
      } else {
        fields.push(node);
      }
    });

    sortedNodes.push(...folders, ...fields);

    return sortedNodes;
  }

  fieldSearchFn(item: {
    term: string;
    label: string;
    timeLabel: string;
    joinLabel: string;
  }) {
    let { term, label, timeLabel, joinLabel } = item;

    let haystack = [
      isDefinedAndNotEmpty(timeLabel)
        ? `${joinLabel} ${timeLabel} ${label}`
        : `${joinLabel} ${label}`
    ];

    let opts = {};
    let uf = new uFuzzy(opts);
    let idxs = uf.filter(haystack, term);

    return idxs != null && idxs.length > 0;
  }

  updateNodeExtra(node: ModelNode): ModelNodeExtra {
    return Object.assign(node, <ModelNodeExtra>{
      isSelected:
        isDefined(this.mconfig?.structId) && node.isField === true
          ? this.mconfig.select.findIndex(x => x === node.id) > -1
          : false,
      isFiltered:
        isDefined(this.mconfig?.structId) && node.isField === true
          ? this.mconfig.filters.findIndex(
              filter => filter.fieldId === node.id
            ) > -1
          : false
    });
  }

  goToFileLine(
    event: MouseEvent,
    fieldFilePath: string,
    fieldLineNumber: number
  ) {
    event.stopPropagation();

    this.uiQuery.updatePart({ secondFileNodeId: undefined });

    let fileIdAr = fieldFilePath.split('/');
    fileIdAr.shift();

    let filePath = fileIdAr.join('/');

    this.navigateService.navigateToFileLine({
      builderLeft: 'Tree',
      encodedFileId: encodeFilePath({ filePath: filePath }),
      lineNumber: fieldLineNumber
    });
  }

  filterHidden() {
    this.itemsTree?.treeModel.doForAll((node: TreeNode) => {
      let isHidden =
        node.parent && node.parent.parent
          ? node.parent.parent.data.hidden ||
            node.parent.data.hidden ||
            node.data.hidden
          : node.parent
            ? node.parent.data.hidden || node.data.hidden
            : node.data.hidden;

      node.setIsHidden(isHidden);
    });
  }

  setModelTreeLevels(modelTreeLevels: ModelTreeLevel) {
    this.uiQuery.updatePart({ modelTreeLevels: modelTreeLevels });
    this.uiService.setUserUi({ modelTreeLevels: modelTreeLevels });
  }
}
