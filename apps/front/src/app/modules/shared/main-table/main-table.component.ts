import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { tap } from 'rxjs/operators';
import { setChartFields } from '#common/functions/set-chart-fields/set-chart-fields';
import { setChartTitleOnSelectChange } from '#common/functions/set-chart-title-on-select-change/set-chart-title-on-select-change';
import { sortChartFieldsOnSelectChange } from '#common/functions/sort-chart-fields-on-select-change/sort-chart-fields-on-select-change';
import { sortFieldsOnSelectChange } from '#common/functions/sort-fields-on-select-change/sort-fields-on-select-change';
import type { ChartX } from '#common/types/backend/parts/chart/chart-x';
import type { MconfigField } from '#common/types/backend/parts/mconfig/mconfig-field';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { FieldClass } from '#common/types/blockml/parts/field/field-class';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { Sorting } from '#common/types/blockml/parts/query/sorting';
import { ChartQuery } from '#front/app/queries/chart.query';
import { ModelQuery } from '#front/app/queries/model.query';
import { ApiService } from '#front/app/services/api.service';
import { ChartService } from '#front/app/services/chart.service';
import { QDataRow } from '#front/app/services/data.service';
import { MconfigService } from '#front/app/services/mconfig.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { StructService } from '#front/app/services/struct.service';

@Component({
  standalone: false,
  selector: 'm-main-table',
  templateUrl: './main-table.component.html',
  styleUrls: ['../data-table/data-table.scss', 'main-table.component.scss']
})
export class MainTableComponent {
  readonly fieldClassDimension: FieldClass = 'dimension';
  readonly fieldClassMeasure: FieldClass = 'measure';
  readonly fieldClassCalculation: FieldClass = 'calculation';

  @Input()
  isTableHeaderWide: boolean;

  @Input()
  isFormat = true;

  @Input()
  modelFields: ModelField[];

  @Input()
  mconfigFields: MconfigField[];

  @Input()
  qData: QDataRow[];

  @Input()
  mconfig: MconfigX;

  @Input()
  isEdit: boolean;

  @Input()
  canAccessModel = true;

  chart: ChartX;
  chart$ = this.chartQuery.select().pipe(
    tap(x => {
      this.chart = x;
    })
  );

  isDrag = false;

  constructor(
    private modelQuery: ModelQuery,
    private chartQuery: ChartQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private mconfigService: MconfigService,
    private chartService: ChartService,
    private structService: StructService,
    private cd: ChangeDetectorRef
  ) {}

  sort(fieldId: string, desc: boolean) {
    if (this.canAccessModel === false) {
      return;
    }

    let newMconfig = this.structService.makeMconfig();

    if (this.mconfig.modelType === 'Malloy') {
      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId,
        queryOperation: {
          type: 'Sort',
          sortFieldId: fieldId,
          desc: desc,
          timezone: newMconfig.timezone
        }
      });
    } else {
      let newSortings: Sorting[] = [];

      let fIndex = newMconfig.sortings.findIndex(
        sorting => sorting.fieldId === fieldId
      );

      if (fIndex > -1 && newMconfig.sortings[fIndex].desc === true && desc) {
        // desc should be removed from sortings and asc should be added to end

        let sorting: Sorting = { fieldId: fieldId, desc: false };

        newSortings = [
          ...newMconfig.sortings.slice(0, fIndex),
          ...newMconfig.sortings.slice(fIndex + 1),
          sorting
        ];
      } else if (
        fIndex > -1 &&
        newMconfig.sortings[fIndex].desc === true &&
        !desc
      ) {
        // not possible in UI
        // asc should be removed from sortings

        newSortings = [
          ...newMconfig.sortings.slice(0, fIndex),
          ...newMconfig.sortings.slice(fIndex + 1)
        ];
      } else if (fIndex > -1 && newMconfig.sortings[fIndex].desc === false) {
        // asc should be removed from sortings
        newSortings = [
          ...newMconfig.sortings.slice(0, fIndex),
          ...newMconfig.sortings.slice(fIndex + 1)
        ];
      } else if (fIndex < 0) {
        // should be added to sortings
        let sorting: Sorting = { fieldId: fieldId, desc: desc };

        newSortings = [...newMconfig.sortings, sorting];
      }

      newMconfig.sortings = newSortings;

      // create sorts
      let newSorts: string[] = [];

      newMconfig.sortings.forEach(sorting =>
        sorting.desc
          ? newSorts.push(`${sorting.fieldId} desc`)
          : newSorts.push(sorting.fieldId)
      );

      newMconfig.sorts =
        newMconfig.sortings.length > 0 ? newSorts.join(', ') : null;

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId
      });
    }
  }

  replaceColumn(column: MconfigField) {
    if (this.canAccessModel === false) {
      return;
    }

    this.myDialogService.showReplaceColumnField({
      apiService: this.apiService,
      chart: this.chart,
      fields: this.modelFields,
      currentField: column
    });
  }

  remove(fieldId: string) {
    if (this.canAccessModel === false) {
      return;
    }

    let newMconfig = this.structService.makeMconfig();

    let fields: ModelField[] = this.modelQuery.getValue().fields;

    if (this.mconfig.modelType === 'Malloy') {
      let { queryOperationType, sortFieldId, desc } = sortFieldsOnSelectChange({
        mconfig: newMconfig,
        selectFieldId: fieldId,
        modelFields: fields,
        mconfigFields: this.mconfig.fields
      });

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId,
        queryOperation: {
          type: 'Remove',
          fieldId: fieldId,
          sortFieldId: sortFieldId,
          desc: desc,
          timezone: newMconfig.timezone
        }
      });
    } else {
      newMconfig = this.mconfigService.removeField({
        newMconfig,
        fieldId: fieldId
      });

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

  drop(event: CdkDragDrop<string[]>) {
    if (this.canAccessModel === false) {
      return;
    }

    let previousFieldIds = this.mconfigFields.map(x => x.id);

    let newColumnsOrder = [...this.mconfigFields.map(x => x.id)];

    let [movedFieldId] = newColumnsOrder.splice(event.previousIndex, 1);

    newColumnsOrder.splice(event.currentIndex, 0, movedFieldId);

    let dimensions = newColumnsOrder.filter(
      fieldId =>
        this.mconfigFields.find(x => x.id === fieldId).fieldClass ===
        'dimension'
    );

    let notDimensions = newColumnsOrder.filter(
      fieldId =>
        this.mconfigFields.find(x => x.id === fieldId).fieldClass !==
        'dimension'
    );

    let moveFieldIds = [...dimensions, ...notDimensions];

    if (
      moveFieldIds.every((value, index) => value === previousFieldIds[index])
    ) {
      return;
    }

    let newMconfig = this.structService.makeMconfig();

    if (this.mconfig.modelType === 'Malloy') {
      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId,
        queryOperation: {
          type: 'Move',
          moveFieldIds: moveFieldIds,
          timezone: newMconfig.timezone
        }
      });
    } else {
      newMconfig.select = moveFieldIds;

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId
      });
    }
  }

  onDragStart() {
    this.isDrag = true;
    document.body.classList.add('force-cursor-grabbing');
  }

  onDragEnd() {
    this.isDrag = false;
    document.body.classList.remove('force-cursor-grabbing');
  }
}
