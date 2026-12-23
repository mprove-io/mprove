import { EMPTY_MCONFIG_FIELD } from '#common/constants/top-front';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Model } from '#common/types/blockml/parts/model/model';
import type { ModelField } from '#common/types/blockml/parts/model/model-field';
import type { ReportField } from '#common/types/blockml/parts/report/report-field';
import type { RowX2 } from '#common/types/front/report/row/row-x-2';
import type { TileX2 } from '#common/types/front/tile/tile-x-2';
import { isParameterListenerCompatible } from '#front/app/functions/is-parameter-listener-compatible';

export function prepareListenerRow(item: {
  row: TileX2 | RowX2;
  model: Model;
  fields: ReportField[];
  swap: Record<string, string[]>;
}): void {
  let { row, model, fields, swap } = item;

  let modelFieldMap: Record<string, ModelField[]> = {};

  let emptyField: ModelField = {
    id: undefined,
    topLabel: EMPTY_MCONFIG_FIELD.topLabel
  } as ModelField;

  fields.forEach(listenerField => {
    modelFieldMap[listenerField.id] = [
      emptyField,
      ...model.fields.filter(field =>
        isParameterListenerCompatible({
          field: field,
          modelId: model.modelId,
          modelType: model.type,
          listenerField: listenerField
        })
      )
    ];

    if (isUndefined(swap[listenerField.id])) {
      swap[listenerField.id] = [undefined];
    }
  });

  row.modelFields = modelFieldMap;
  row.mconfigListenSwap = swap;
}
