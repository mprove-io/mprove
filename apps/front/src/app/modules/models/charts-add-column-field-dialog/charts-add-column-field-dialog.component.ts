import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  ReactiveFormsModule
} from '@angular/forms';
import uFuzzy from '@leeoniya/ufuzzy';
import { DialogRef } from '@ngneat/dialog';
import { TippyDirective } from '@ngneat/helipopper';

import { DOUBLE_UNDERSCORE } from '#common/constants/top';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { setChartFields } from '#common/functions/set-chart-fields/set-chart-fields';
import { setChartTitleOnSelectChange } from '#common/functions/set-chart-title-on-select-change/set-chart-title-on-select-change';
import { sortChartFieldsOnSelectChange } from '#common/functions/sort-chart-fields-on-select-change/sort-chart-fields-on-select-change';
import { sortFieldsOnSelectChange } from '#common/functions/sort-fields-on-select-change/sort-fields-on-select-change';
import type { ChartX } from '#common/types/backend/parts/chart/chart-x';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ModelFieldY } from '#common/types/blockml/parts/model/model-field-y';
import type { ModelNode } from '#common/types/blockml/parts/model/model-node';
import { ApiService } from '#front/app/services/api.service';
import { ChartService } from '#front/app/services/chart.service';
import { StructService } from '#front/app/services/struct.service';
import { SharedModule } from '../../shared/shared.module';

export type ChartsAddColumnFieldDialogData = {
  apiService: ApiService;
  chart: ChartX;
  fields: ModelFieldY[];
};

@Component({
  selector: 'm-charts-add-column-field-dialog',
  templateUrl: './charts-add-column-field-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, ReactiveFormsModule, SharedModule, TippyDirective]
})
export class ChartsAddColumnFieldDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  chart: ChartX;
  fields: ModelFieldY[];
  matchFields: ModelField[];

  addFieldForm: FormGroup<{
    selectField: FormControl<string>;
  }>;

  isFieldAlreadySelected = false;
  newColumnFieldId: string;

  constructor(
    public ref: DialogRef<ChartsAddColumnFieldDialogData>,
    private fb: FormBuilder,
    private structService: StructService,
    private chartService: ChartService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.addFieldForm = this.fb.group({
      selectField: this.fb.control<string>(undefined)
    });

    this.chart = this.ref.data.chart;

    this.fields = this.ref.data.fields;

    let fieldById: Map<string, ModelFieldY> = new Map(
      this.fields.map(field => [field.id, field])
    );

    this.structService.model.nodes.forEach(root => {
      this.applyTreeLabelsRecursive({
        nodes: root.children ?? [],
        topLabel: root.label,
        fieldById: fieldById
      });
    });

    this.matchFields = Array.from(fieldById.values())
      .filter(x => x.hidden === false && x.fieldClass !== 'filter')
      .sort((a, b) =>
        a.fieldClass !== 'dimension' && b.fieldClass === 'dimension'
          ? -1
          : a.fieldClass === 'dimension' && b.fieldClass !== 'dimension'
            ? 1
            : 0
      );
  }

  private applyTreeLabelsRecursive(item: {
    nodes: ModelNode[];
    topLabel: string;
    fieldById: Map<string, ModelFieldY>;
  }): void {
    let { nodes, topLabel, fieldById } = item;

    nodes.forEach(node => {
      if (!node.isField) {
        this.applyTreeLabelsRecursive({
          nodes: node.children ?? [],
          topLabel: node.id.startsWith('tree.')
            ? `${topLabel} ${node.label}`
            : topLabel,
          fieldById: fieldById
        });

        return;
      }

      let field: ModelFieldY = fieldById.get(node.id);

      let isTreeField: boolean = node.id.includes(DOUBLE_UNDERSCORE);

      if (isUndefined(field) || !isTreeField) {
        return;
      }

      fieldById.set(node.id, {
        ...field,
        topLabel: topLabel,
        label: node.label,
        partLabel: `${topLabel} ${node.label}`
      });
    });
  }

  selectFieldChange() {
    (document.activeElement as HTMLElement).blur();

    this.isFieldAlreadySelected =
      this.chart.tiles[0].mconfig.select.indexOf(this.newColumnFieldId) > -1;
  }

  save() {
    if (isUndefined(this.newColumnFieldId)) {
      return;
    }

    let newMconfig = this.structService.makeMconfig();

    if (newMconfig.modelType === 'Malloy') {
      let { queryOperationType, sortFieldId, desc } = sortFieldsOnSelectChange({
        mconfig: newMconfig,
        selectFieldId: this.newColumnFieldId,
        modelFields: this.fields,
        mconfigFields: newMconfig.fields
      });

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId,
        queryOperation: {
          type: queryOperationType,
          fieldId: this.newColumnFieldId,
          sortFieldId: sortFieldId,
          desc: desc,
          timezone: newMconfig.timezone
        }
      });
    } else {
      newMconfig.select = [...newMconfig.select, this.newColumnFieldId];

      newMconfig = setChartTitleOnSelectChange({
        mconfig: newMconfig,
        fields: this.fields
      });

      newMconfig = setChartFields({
        mconfig: newMconfig,
        fields: this.fields
      });

      newMconfig = sortChartFieldsOnSelectChange({
        mconfig: newMconfig,
        fields: this.fields
      });

      this.chartService.editChart({
        mconfig: newMconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId
      });
    }

    this.ref.close();
  }

  searchFn(term: string, modelField: ModelField) {
    let haystack = [
      isDefinedAndNotEmpty(modelField.groupLabel)
        ? `${modelField.topLabel} ${modelField.groupLabel} - ${modelField.label}`
        : `${modelField.topLabel} ${modelField.label}`
    ];

    let opts = {};
    let uf = new uFuzzy(opts);
    let idxs = uf.filter(haystack, term);

    return idxs != null && idxs.length > 0;
  }

  cancel() {
    this.ref.close();
  }
}
