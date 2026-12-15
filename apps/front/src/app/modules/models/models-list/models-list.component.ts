import { ChangeDetectorRef, Component, type OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { combineLatest } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MODELS_LIST_PAGE_TITLE } from '#common/constants/page-titles';
import { EMPTY_CHART_ID } from '#common/constants/top';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import type { ModelX } from '#common/types/backend/parts/model/model-x';
import { MemberQuery } from '#front/app/queries/member.query';
import { ModelsQuery } from '#front/app/queries/models.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { NavigateService } from '#front/app/services/navigate.service';
import type { CatalogItemMatch } from '../../shared/catalog-search/match-catalog-items';
import { matchModels } from '../../shared/catalog-search/match-models';
import {
  CATALOG_SEARCH_PREVIEW_LIMIT,
  type SearchNode
} from '../../shared/catalog-search/search-node';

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
      .map(({ item: model, matchedFieldLabels }) => ({
        kind: 'result',
        id: model.modelId,
        label: model.label || model.modelId,
        matchedFieldLabels: matchedFieldLabels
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

  async applyModelsSearch(item: { word: string }): Promise<void> {
    let { word } = item;

    await this.navigateService.navigateToModelsList({ search: word });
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
