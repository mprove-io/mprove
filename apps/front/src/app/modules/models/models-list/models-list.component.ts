import { ChangeDetectorRef, Component, type OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { combineLatest } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MODELS_LIST_PAGE_TITLE } from '#common/constants/page-titles';
import { EMPTY_CHART_ID } from '#common/constants/top';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { ModelX } from '#common/types/backend/parts/model/model-x';
import type { FieldClass } from '#common/types/blockml/parts/field/field-class';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import { MemberQuery } from '#front/app/queries/member.query';
import { ModelsQuery } from '#front/app/queries/models.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ChartService } from '#front/app/services/chart.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { StructService } from '#front/app/services/struct.service';
import type { CatalogItemMatch } from '../../shared/catalog-search/match-catalog-items';
import { matchModels } from '../../shared/catalog-search/match-models';
import {
  CATALOG_SEARCH_PREVIEW_LIMIT,
  type SearchField,
  type SearchNode
} from '../../shared/catalog-search/search-node';
import { makeDefaultParameterFraction } from '../../shared/parameter-filters/make-default-parameter-fraction';

@Component({
  standalone: false,
  selector: 'm-models-list',
  templateUrl: './models-list.component.html'
})
export class ModelsListComponent implements OnInit {
  pageTitle = MODELS_LIST_PAGE_TITLE;

  models: ModelX[] = [];

  filteredModels: ModelX[];

  isExplorer = false;
  isExplorer$ = this.memberQuery.isExplorer$.pipe(
    tap(x => {
      this.isExplorer = x;
      this.cd.detectChanges();
    })
  );

  models$ = combineLatest([
    this.modelsQuery.select(),
    this.route.queryParamMap
  ]).pipe(
    tap(([state, params]) => {
      this.word = params.get('search') ?? '';

      this.models = state.models.filter(model => model.hasAccess === true);

      let matches: ModelX[] = isDefinedAndNotEmpty(this.word)
        ? matchModels({ models: this.models, word: this.word }).map(
            match => match.item
          )
        : this.models;

      this.filteredModels = matches.sort((a, b) => {
        let aLabel = a.label || a.modelId;
        let bLabel = b.label || b.modelId;

        return aLabel > bLabel ? 1 : bLabel > aLabel ? -1 : 0;
      });

      this.cd.detectChanges();
    })
  );

  readonly previewModelsSearch = (word: string): SearchNode[] => {
    let matches: CatalogItemMatch<ModelX>[] = matchModels({
      models: this.models,
      word: word
    });

    let preview: SearchNode[] = matches
      .slice(0, CATALOG_SEARCH_PREVIEW_LIMIT)
      .map(({ item: model, matchedFields }) => ({
        kind: 'model',
        id: model.modelId,
        label: word
          .toLowerCase()
          .split(/\s+/)
          .some(term => model.spaceFullTitle?.toLowerCase().includes(term))
          ? `${model.spaceFullTitle} / ${model.label || model.modelId}`
          : model.label || model.modelId,
        matchedFields: this.orderSearchFields({
          model: model,
          fields: matchedFields
        })
      }));

    return preview;
  };

  word = '';

  constructor(
    private route: ActivatedRoute,
    private cd: ChangeDetectorRef,
    private uiQuery: UiQuery,
    private modelsQuery: ModelsQuery,
    private memberQuery: MemberQuery,
    private navigateService: NavigateService,
    private structService: StructService,
    private chartService: ChartService,
    private title: Title
  ) {}

  ngOnInit(): void {
    this.title.setTitle(this.pageTitle);
  }

  trackByFn(index: number, item: ModelX) {
    return item.modelId;
  }

  rowMenuOnClick(event: any) {
    event.stopPropagation();
  }

  goToFile(event: any, model: ModelX) {
    event.stopPropagation();

    this.uiQuery.updatePart({ secondFileNodeId: undefined });

    let fileIdAr = model.filePath.split('/');
    fileIdAr.shift();

    let filePath = fileIdAr.join('/');

    this.navigateService.navigateToFileLine({
      builderLeft: 'Tree',
      encodedFileId: encodeFilePath({ filePath: filePath })
    });
  }

  private orderSearchFields(item: {
    model: ModelX;
    fields: SearchField[];
  }): SearchField[] {
    let { model, fields } = item;

    if (fields.length < 2) {
      return fields;
    }

    let classOrder: FieldClass[] = [
      'measure',
      'calculation',
      'dimension',
      'filter'
    ];

    let treeOrder: Map<string, number> = new Map();

    model.nodes?.forEach(join => {
      join.children?.forEach(node => {
        if (node.children?.length > 0) {
          node.children.forEach(leaf => treeOrder.set(leaf.id, treeOrder.size));
        } else {
          treeOrder.set(node.id, treeOrder.size);
        }
      });
    });

    let orderedFields: SearchField[] = [...fields].sort(
      (a, b) =>
        classOrder.indexOf(a.fieldClass) - classOrder.indexOf(b.fieldClass) ||
        (treeOrder.get(a.id) ?? treeOrder.size) -
          (treeOrder.get(b.id) ?? treeOrder.size)
    );

    return orderedFields;
  }

  async applyModelsSearch(item: { word: string }): Promise<void> {
    let { word } = item;

    await this.navigateService.navigateToModelsList({ search: word });
  }

  createFieldDraft(item: { modelId: string; fieldId: string }): void {
    let { modelId, fieldId } = item;

    let model: ModelX = this.models.find(
      candidate => candidate.modelId === modelId
    );

    let field: ModelField = model?.fields.find(
      candidate => candidate.id === fieldId && !candidate.hidden
    );

    if (isUndefined(field)) {
      return;
    }

    let mconfig: MconfigX = this.structService.makeEmptyMconfig({
      model: model
    });

    this.uiQuery.updatePart({ showSchema: true });

    if (field.fieldClass === 'filter') {
      let isStore: boolean = model.type === 'Store';

      let fraction: Fraction = makeDefaultParameterFraction({
        field: {
          id: fieldId,
          label: field.label,
          fractions: [],
          result: field.result,
          storeModel: isStore ? modelId : undefined,
          storeFilter: isStore ? fieldId : undefined,
          storeResult: field.result,
          storeContent: model.storeContent
        },
        isPlainAny: true
      });

      if (isUndefined(fraction)) {
        return;
      }

      mconfig.filters = [{ fieldId: fieldId, fractions: [fraction] }];

      this.chartService.editChart({
        mconfig: mconfig,
        isDraft: false,
        chartId: EMPTY_CHART_ID
      });
    } else {
      this.chartService.toggleField({
        mconfig: mconfig,
        fields: model.fields,
        fieldId: fieldId,
        isSelected: false,
        isDraft: false,
        chartId: EMPTY_CHART_ID
      });
    }
  }

  async navigateToModel(item: { modelId: string }): Promise<void> {
    let { modelId } = item;

    if (this.models.findIndex(model => model.modelId === modelId) < 0) {
      return;
    }

    await this.navigateService.navigateToChart({
      modelId: modelId,
      chartId: EMPTY_CHART_ID
    });
  }
}
