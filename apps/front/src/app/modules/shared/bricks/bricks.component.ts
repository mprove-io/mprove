import { Component, Input, type OnChanges } from '@angular/core';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { ModelX } from '#common/types/backend/parts/model/model-x';
import { makeModelParameterFields } from '#front/app/functions/make-model-parameter-fields';
import { ModelsQuery } from '#front/app/queries/models.query';
import type { ParameterField } from '../parameter-filters/parameter-field';

@Component({
  standalone: false,
  selector: 'm-bricks',
  templateUrl: './bricks.component.html'
})
export class BricksComponent implements OnChanges {
  @Input({ required: true }) mconfig: MconfigX;
  @Input() listen?: Record<string, string>;
  @Input() readOnlyTooltip?: string;

  fields: ParameterField[] = [];

  constructor(private modelsQuery: ModelsQuery) {}

  ngOnChanges(): void {
    let model: ModelX = this.modelsQuery
      .getValue()
      .models.find(candidate => candidate.modelId === this.mconfig?.modelId);

    this.fields = makeModelParameterFields({
      mconfig: this.mconfig,
      storeContent: model?.storeContent,
      listen: this.listen,
      isAllowSuggestions: false
    });
  }
}
