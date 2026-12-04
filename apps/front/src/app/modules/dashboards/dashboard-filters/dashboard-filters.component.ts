import { Component, Input, type OnChanges } from '@angular/core';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeId } from '#common/functions/make-id/make-id';
import type { DashboardX } from '#common/types/backend/parts/dashboard/dashboard-x';
import type { ModelX } from '#common/types/backend/parts/model/model-x';
import type { TileX } from '#common/types/backend/parts/tile/tile-x';
import type { DashboardField } from '#common/types/blockml/parts/dashboard/dashboard-field';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import { makeModelParameterFields } from '#front/app/functions/make-model-parameter-fields';
import { makeTopParameterFields } from '#front/app/functions/make-top-parameter-fields';
import { ModelsQuery } from '#front/app/queries/models.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { DashboardService } from '#front/app/services/dashboard.service';
import { makeDefaultParameterFraction } from '../../shared/parameter-filters/make-default-parameter-fraction';
import type { ParameterField } from '../../shared/parameter-filters/parameter-field';
import type { ParameterFractionsChange } from '../../shared/parameter-filters/parameter-fractions-change';
import type { ParameterListenerChange } from '../../shared/parameter-filters/parameter-listener-change';
import type { SearchablePickerOption } from '../../shared/searchable-picker/searchable-picker.component';

@Component({
  standalone: false,
  selector: 'm-dashboard-filters',
  templateUrl: './dashboard-filters.component.html'
})
export class DashboardFiltersComponent implements OnChanges {
  @Input({ required: true }) dashboard: DashboardX;
  @Input() tile?: TileX;

  fields: ParameterField[] = [];

  filterOptions: SearchablePickerOption[] = [];

  private tileModel?: ModelX;

  constructor(
    private dashboardService: DashboardService,
    private modelsQuery: ModelsQuery,
    private uiQuery: UiQuery
  ) {}

  ngOnChanges(): void {
    if (isUndefined(this.tile)) {
      this.filterOptions = [];
      this.tileModel = undefined;

      this.fields = makeTopParameterFields({
        fields: this.dashboard.fields,
        storeModels: this.dashboard.storeModels
      });

      return;
    }

    let model: ModelX = this.modelsQuery
      .getValue()
      .models.find(candidate => candidate.modelId === this.tile.modelId);

    this.tileModel = model;

    this.fields = makeModelParameterFields({
      mconfig: this.tile.mconfig,
      storeContent: model?.storeContent,
      listenerFields: this.dashboard.fields,
      listen: this.tile.listen,
      isAllowSuggestions: this.tile.hasAccessToModel
    });

    let activeFieldIds: Set<string> = new Set([
      ...(this.tile.mconfig?.filters ?? []).map(filter => filter.fieldId),
      ...Object.keys(this.tile.listen)
    ]);

    this.filterOptions =
      this.tile.hasAccessToModel === true
        ? (model?.fields ?? [])
            .filter(field => {
              let isAlreadyFiltered: boolean = activeFieldIds.has(field.id);

              return field.hidden === false && !isAlreadyFiltered;
            })
            .map(field => ({
              value: field.id,
              label: [field.topLabel, field.groupLabel, field.label]
                .filter(Boolean)
                .join(' - ')
            }))
            .sort((a, b) => a.label.localeCompare(b.label))
        : [];
  }

  addFilter(item: { fieldId: string }): void {
    let { fieldId } = item;

    if (this.filterOptions.findIndex(option => option.value === fieldId) < 0) {
      return;
    }

    let field: ModelField = this.tileModel.fields.find(
      candidate => candidate.id === fieldId
    );

    let isStore: boolean = this.tileModel.type === 'Store';

    let fraction: Fraction = makeDefaultParameterFraction({
      field: {
        id: field.id,
        label: field.label,
        fractions: [],
        result: field.result,
        storeModel: isStore ? this.tileModel.modelId : undefined,
        storeContent: this.tileModel.storeContent,
        storeResult: isStore ? field.result : undefined,
        storeFilter:
          isStore && field.fieldClass === 'filter' ? field.id : undefined
      },
      isPlainAny: false
    });

    if (isDefined(fraction)) {
      this.saveTileFilter({ fieldId: fieldId, fractions: [fraction] });
    }
  }

  changeFractions(item: ParameterFractionsChange): void {
    let { fieldId, fractions } = item;

    if (isDefined(this.tile)) {
      this.saveTileFilter({ fieldId: fieldId, fractions: fractions });

      return;
    }

    let fields: DashboardField[] = this.dashboard.fields.flatMap(field =>
      field.id !== fieldId
        ? [field]
        : fractions.length === 0
          ? []
          : [{ ...field, fractions: fractions }]
    );

    let tiles: TileX[] =
      fractions.length === 0
        ? this.dashboard.tiles.map(tile => {
            let listen: TileX['listen'] = { ...tile.listen };

            let deletedFilterFieldIds: string[] = Object.keys(listen).filter(
              key => listen[key] === fieldId
            );

            deletedFilterFieldIds.forEach(key => {
              delete listen[key];
            });

            let updatedTile: TileX = {
              ...tile,
              listen: listen,
              deletedFilterFieldIds: deletedFilterFieldIds
            };

            return updatedTile;
          })
        : this.dashboard.tiles;

    this.save({ tiles: tiles, fields: fields });
  }

  changeListener(item: ParameterListenerChange): void {
    let { fieldId, listenerId } = item;

    let field: ParameterField = this.fields.find(
      candidate => candidate.id === fieldId
    );

    this.saveTileFilter({
      fieldId: fieldId,
      listenerId: listenerId,
      fractions: isUndefined(listenerId) ? field?.fractions : undefined
    });
  }

  private saveTileFilter(item: {
    fieldId: string;
    fractions?: Fraction[];
    listenerId?: string;
  }): void {
    let { fieldId, fractions, listenerId } = item;

    let listen: TileX['listen'] = { ...this.tile.listen };

    if (isDefined(listenerId)) {
      listen[fieldId] = listenerId;
    } else {
      delete listen[fieldId];
    }

    let tiles: TileX[] = this.dashboard.tiles.map(tile =>
      tile.title === this.tile.title
        ? {
            ...tile,
            listen: listen,
            deletedFilterFieldIds:
              fractions?.length === 0 ? [fieldId] : undefined,
            filterUpdate:
              fractions?.length > 0
                ? { fieldId: fieldId, fractions: fractions }
                : undefined
          }
        : tile
    );

    this.save({ tiles: tiles, fields: this.dashboard.fields });
  }

  private save(item: { tiles: TileX[]; fields: DashboardField[] }): void {
    let { tiles, fields } = item;

    this.dashboardService.editDashboard({
      isDraft: this.dashboard.draft,
      tiles: tiles,
      oldDashboardId: this.dashboard.dashboardId,
      newDashboardId: makeId(),
      newDashboardFields: fields,
      timezone: this.uiQuery.getValue().timezone,
      isQueryCache: false,
      cachedQueryMconfigIds: []
    });
  }
}
